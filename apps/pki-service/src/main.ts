import { corsOptions, enforceBootGuard, serviceAuthHeaders, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import { recordAuditEvent } from '@buffrsandbox/audit';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module, ForbiddenException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { addBusinessDays, classify, type ClassifyInput } from './process';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * CRAN Root CA / CSP-accreditation workflow simulation under the Electronic
 * Transactions Act 4 of 2019 Chapter 5 (ss.41-48). Never auto-accredits.
 * Owns: csp_accreditations, csp_accreditation_status_log (0051). s.43(2)
 * requires a publicly accessible database of accreditations/revocations --
 * GET /accreditations and GET /accreditations/:id are not org-scoped.
 */
const SERVICE_NAME = 'pki-service';
const ACCREDITATION_CLASSES = ['PRODUCT', 'SERVICE', 'PROVIDER', 'RENDERER'];
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

async function logAuditEvent(orgId: string, resourceId: string, payload: Record<string, unknown>) {
  await recordAuditEvent({ orgId, eventType: 'CSP_ACCREDITATION_STATUS_CHANGE', resourceType: 'csp_accreditation', resourceId, payload });
}

async function writeStatusLog(
  orgId: string,
  accreditationId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO csp_accreditation_status_log
       (status_log_id, org_id, accreditation_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, accreditationId, oldStatus, newStatus, reason],
  );
}

/** Accreditation decisions belong to CRAN (ETA 2019 s.41-46): a human caller in a CRAN supervisor org, never a service call. */
async function requireCran(orgId: string, headers: Record<string, string | undefined>) {
  if (!headers['x-user-id'] || headers['x-auth-trust-mode'] === 'service') {
    throw new ForbiddenException('accreditation_decision_requires_named_user');
  }
  const { rowCount } = await getPool().query(
    `SELECT 1 FROM organizations WHERE org_id = $1 AND metadata->>'regulator_code' = 'CRAN' AND deleted_at IS NULL`,
    [orgId],
  );
  if (!rowCount) throw new ForbiddenException('accreditation_decision_requires_cran');
}

@Controller()
class AppController {
  /** Regulation 5(2): decide within the configured calendar days of receipt, extendable by the configured maximum. The CRAN briefing's business-day target is returned beside it. */
  private async decisionTarget(row: { status: string; created_at: Date }) {
    const cfg = Object.fromEntries((await getPool().query(`SELECT code, metadata->>'value' AS v FROM type_definition WHERE domain = 'cran_accreditation_policy' AND code IN ('DECISION_PERIOD_DAYS', 'DECISION_EXTENSION_MAX_DAYS', 'DECISION_TARGET_BUSINESS_DAYS') AND active = true`)).rows.map((r) => [r.code, Number(r.v)]));
    const days = cfg.DECISION_PERIOD_DAYS;
    if (!Number.isFinite(days)) return null;
    const from = new Date(row.created_at);
    const plus = (n: number) => new Date(from.getTime() + n * 86_400_000).toISOString();
    return {
      days,
      due_by: plus(days),
      latest_if_extended: plus(days + (cfg.DECISION_EXTENSION_MAX_DAYS || 0)),
      business_days: cfg.DECISION_TARGET_BUSINESS_DAYS ?? null,
      business_days_due_by: Number.isFinite(cfg.DECISION_TARGET_BUSINESS_DAYS) ? addBusinessDays(from, cfg.DECISION_TARGET_BUSINESS_DAYS).toISOString() : null,
      applies: row.status === 'PENDING',
    };
  }

  /** One numeric value of the cran_accreditation_policy domain (NaN when the row is missing). */
  private async policyValue(code: string): Promise<number> {
    const { rows } = await getPool().query(
      `SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'cran_accreditation_policy' AND code = $1 AND active = true`,
      [code],
    );
    return Number(rows[0]?.v);
  }

  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3041, simulation: true, root_ca: 'CRAN National Root CA (simulation only)' };
  }

  @Post('accreditations')
  async apply(
    @Body()
    body: {
      applicant_name: string;
      accreditation_class: string;
      product_or_service_name: string;
      purpose: string;
      applicant_org_id?: string;
      claimed_by_applicant?: boolean;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.applicant_name || !body?.product_or_service_name || !body?.purpose) {
      return { error: 'applicant_name_product_or_service_name_and_purpose_required' };
    }
    if (!ACCREDITATION_CLASSES.includes(body.accreditation_class)) {
      return { error: 'invalid_accreditation_class', valid: ACCREDITATION_CLASSES };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO csp_accreditations
         (id, org_id, applicant_name, applicant_org_id, accreditation_class,
          product_or_service_name, purpose, status, claimed_by_applicant)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', $8)`,
      [
        id,
        org,
        body.applicant_name,
        body.applicant_org_id || null,
        body.accreditation_class,
        body.product_or_service_name,
        body.purpose,
        Boolean(body.claimed_by_applicant),
      ],
    );
    await writeStatusLog(org, id, null, 'PENDING', 'application_submitted');
    return { id, status: 'PENDING' };
  }

  /** Public database (ETA s.43(2)) -- not org-scoped. */
  @Get('accreditations')
  async list() {
    const { rows } = await getPool().query(
      `SELECT id, applicant_name, accreditation_class, product_or_service_name,
              certificate_number, status, issued_at, expires_at, suspended_until,
              claimed_by_applicant, created_at
       FROM csp_accreditations
       WHERE publicly_listed = true AND deleted_at IS NULL
       ORDER BY created_at DESC`,
    );
    return { accreditations: rows, note: 'ETA 2019 s.43(2) publicly accessible database' };
  }

  @Get('accreditations/:id')
  async get(@Param('id') id: string) {
    const { rows } = await getPool().query(
      `SELECT id, org_id, applicant_name, applicant_org_id, accreditation_class,
              product_or_service_name, purpose, certificate_number, status,
              issued_at, expires_at, suspended_until, revoked_reason, notice_reference,
              claimed_by_applicant, created_at, updated_at
       FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (rows.length === 0) return { error: 'accreditation_not_found' };
    return { ...rows[0], decision_target: await this.decisionTarget(rows[0]) };
  }

  /** The process CRAN described, from configuration: stages, required documents, the two paths, and the numbers. */
  @Get('accreditation-process')
  async process() {
    const { rows } = await getPool().query(
      `SELECT domain, code, label, sort_order, metadata FROM type_definition
       WHERE domain IN ('cran_accreditation_stage', 'cran_accreditation_document', 'cran_accreditation_path', 'cran_accreditation_policy') AND active = true
       ORDER BY domain, sort_order`,
    );
    const of = (d: string) => rows.filter((r) => r.domain === d).map((r) => ({ code: r.code, label: r.label, ...r.metadata }));
    return {
      stages: of('cran_accreditation_stage'),
      documents: of('cran_accreditation_document'),
      paths: of('cran_accreditation_path'),
      policy: Object.fromEntries(of('cran_accreditation_policy').map((p) => [p.code, p.value])),
      note: 'Simulation of the process CRAN described on 14 September 2026. CRAN decides; nothing here accredits anyone.',
    };
  }

  /** Does a service need accreditation or recognition? The three-question test from the CRAN briefing. */
  @Post('accreditation-process/classify')
  classify(@Body() body: ClassifyInput) {
    return classify(body || {});
  }

  @Get('accreditations/:id/certificate')
  async certificate(@Param('id') id: string) {
    const { rows } = await getPool().query(
      `SELECT applicant_name, applicant_org_id, product_or_service_name, purpose,
              accreditation_class, certificate_number, status, issued_at, expires_at
       FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (rows.length === 0) return { error: 'accreditation_not_found' };
    if (rows[0].status !== 'ACCREDITED') {
      return { error: 'not_accredited', status: rows[0].status };
    }
    const row = rows[0];
    return {
      name: row.applicant_name,
      product_or_service_name: row.product_or_service_name,
      purpose: row.purpose,
      accreditation_class: row.accreditation_class,
      certificate_number: row.certificate_number,
      issued_at: row.issued_at,
      expires_at: row.expires_at,
      note: 'ETA 2019 s.42(4) certificate of accreditation',
    };
  }

  @Post('accreditations/:id/accredit')
  async accredit(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | undefined> = {}) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await requireCran(org, headers);
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (current.rows[0].status !== 'PENDING') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'PENDING' };
    }
    const certificateNumber = `CRAN-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    // Certificate validity is configuration (Accreditation Regulations, regulation 6: four years), not a constant.
    const validityYears = await this.policyValue('CERTIFICATE_VALIDITY_YEARS');
    if (!Number.isFinite(validityYears) || validityYears <= 0) return { error: 'certificate_validity_not_configured' };
    const expiry = new Date();
    expiry.setUTCFullYear(expiry.getUTCFullYear() + validityYears);
    const expiresAt = expiry.toISOString();
    await logAuditEvent(org, id, {
      old_status: 'PENDING',
      new_status: 'ACCREDITED',
      certificate_number: certificateNumber,
    });
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'ACCREDITED', certificate_number = $1, issued_at = now(),
           expires_at = $2, updated_at = now()
       WHERE id = $3`,
      [certificateNumber, expiresAt, id],
    );
    await writeStatusLog(org, id, 'PENDING', 'ACCREDITED', 'accredited');
    return { id, status: 'ACCREDITED', certificate_number: certificateNumber, expires_at: expiresAt };
  }

  @Post('accreditations/:id/suspend')
  async suspend(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Headers('x-org-id') orgId?: string,
    @Headers() headers: Record<string, string | undefined> = {},
  ) {
    if (!body?.reason) return { error: 'reason_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await requireCran(org, headers);
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (current.rows[0].status !== 'ACCREDITED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'ACCREDITED' };
    }
    const suspendedUntil = new Date(Date.now() + NINETY_DAYS_MS).toISOString();
    await logAuditEvent(org, id, { old_status: 'ACCREDITED', new_status: 'SUSPENDED_90_DAY', reason: body.reason });
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'SUSPENDED_90_DAY', suspended_until = $1, updated_at = now()
       WHERE id = $2`,
      [suspendedUntil, id],
    );
    await writeStatusLog(org, id, 'ACCREDITED', 'SUSPENDED_90_DAY', body.reason);
    return { id, status: 'SUSPENDED_90_DAY', suspended_until: suspendedUntil, note: 'ETA 2019 s.46(3) 90-day immediate suspension' };
  }

  @Post('accreditations/:id/revoke')
  async revoke(
    @Param('id') id: string,
    @Body() body: { reason: string; notice_reference: string },
    @Headers('x-org-id') orgId?: string,
    @Headers() headers: Record<string, string | undefined> = {},
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    // Revocation is a CRAN decision like every other accreditation decision (ETA 2019 s.46): a named user in a CRAN supervisor organisation.
    await requireCran(org, headers);
    if (!body?.reason || !body?.notice_reference) {
      return { error: 'reason_and_notice_reference_required', note: 'ETA 2019 s.46(1)-(2) notice and opportunity to respond' };
    }
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (!['ACCREDITED', 'SUSPENDED_90_DAY'].includes(current.rows[0].status)) {
      return { error: 'invalid_transition', current_status: current.rows[0].status };
    }
    const fromStatus = current.rows[0].status;
    await logAuditEvent(org, id, {
      old_status: fromStatus,
      new_status: 'REVOKED',
      reason: body.reason,
      notice_reference: body.notice_reference,
    });
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'REVOKED', revoked_reason = $1, notice_reference = $2, updated_at = now()
       WHERE id = $3`,
      [body.reason, body.notice_reference, id],
    );
    await writeStatusLog(org, id, fromStatus, 'REVOKED', body.reason);
    return { id, status: 'REVOKED' };
  }

  /** Lift a 90-day suspension back to ACCREDITED (remedy accepted). */
  @Post('accreditations/:id/unsuspend')
  async unsuspend(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Headers('x-org-id') orgId?: string,
    @Headers() headers: Record<string, string | undefined> = {},
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await requireCran(org, headers);
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (current.rows[0].status !== 'SUSPENDED_90_DAY') {
      return {
        error: 'invalid_transition',
        current_status: current.rows[0].status,
        expected: 'SUSPENDED_90_DAY',
      };
    }
    const reason = body?.reason || 'suspension_lifted';
    await logAuditEvent(org, id, { old_status: 'SUSPENDED_90_DAY', new_status: 'ACCREDITED', reason });
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'ACCREDITED', suspended_until = NULL, updated_at = now()
       WHERE id = $1`,
      [id],
    );
    await writeStatusLog(org, id, 'SUSPENDED_90_DAY', 'ACCREDITED', reason);
    return { id, status: 'ACCREDITED' };
  }

  /** Mark ACCREDITED rows past expires_at as EXPIRED (operator-triggered sweep). */
  @Post('accreditations/expire-due')
  async expireDue(@Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | undefined> = {}) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await requireCran(org, headers);
    const { rows } = await getPool().query(
      `SELECT id FROM csp_accreditations
       WHERE status = 'ACCREDITED'
         AND expires_at IS NOT NULL
         AND expires_at < now()
         AND deleted_at IS NULL`,
    );
    const expired: string[] = [];
    for (const row of rows) {
      await logAuditEvent(org, row.id, { old_status: 'ACCREDITED', new_status: 'EXPIRED' });
      await getPool().query(
        `UPDATE csp_accreditations SET status = 'EXPIRED', updated_at = now() WHERE id = $1`,
        [row.id],
      );
      await writeStatusLog(org, row.id, 'ACCREDITED', 'EXPIRED', 'past_expires_at');
      expired.push(row.id);
    }
    return { expired_count: expired.length, expired_ids: expired };
  }

  @Post('accreditations/:id/expire')
  async expire(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers() headers: Record<string, string | undefined> = {}) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    await requireCran(org, headers);
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (current.rows[0].status !== 'ACCREDITED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'ACCREDITED' };
    }
    await logAuditEvent(org, id, { old_status: 'ACCREDITED', new_status: 'EXPIRED' });
    await getPool().query(
      `UPDATE csp_accreditations SET status = 'EXPIRED', updated_at = now() WHERE id = $1`,
      [id],
    );
    await writeStatusLog(org, id, 'ACCREDITED', 'EXPIRED', 'expired');
    return { id, status: 'EXPIRED' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('pki-service');

async function bootstrap() {
  enforceBootGuard('pki-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'pki-service');
  app.enableCors(corsOptions());
  // The register of accredited providers is public by law (ETA s.43(2)); everything else needs a session.
  app.use(createTenantMiddleware({ openRoutes: ['GET /accreditations'] }));
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3041, '0.0.0.0');
  logger.info('listening', { port: Number(process.env.PORT) || 3041 });
}
bootstrap();
