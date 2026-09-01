import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * CRAN Root CA / CSP-accreditation workflow simulation under the Electronic
 * Transactions Act 4 of 2019 Chapter 5 (ss.41-48). Never auto-accredits.
 * Owns: csp_accreditations, csp_accreditation_status_log (0051). s.43(2)
 * requires a publicly accessible database of accreditations/revocations --
 * GET /accreditations and GET /accreditations/:id are not org-scoped.
 */
const SERVICE_NAME = 'pki-service';
const UPSTREAM_AUDIT = process.env.UPSTREAM_AUDIT || 'http://127.0.0.1:3012';
const ACCREDITATION_CLASSES = ['PRODUCT', 'SERVICE', 'PROVIDER', 'RENDERER'];
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

async function logAuditEvent(orgId: string, resourceId: string, payload: Record<string, unknown>) {
  try {
    await fetch(`${UPSTREAM_AUDIT}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId },
      body: JSON.stringify({
        event_type: 'CSP_ACCREDITATION_STATUS_CHANGE',
        resource_type: 'csp_accreditation',
        resource_id: resourceId,
        payload,
      }),
    });
  } catch {
    // audit-service optional during rollout
  }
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

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3041 };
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
      `SELECT id, org_id, applicant_name, accreditation_class, product_or_service_name,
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
    return rows[0];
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
  async accredit(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (current.rows[0].status !== 'PENDING') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'PENDING' };
    }
    const certificateNumber = `CRAN-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'ACCREDITED', certificate_number = $1, issued_at = now(), updated_at = now()
       WHERE id = $2`,
      [certificateNumber, id],
    );
    await writeStatusLog(org, id, 'PENDING', 'ACCREDITED', 'accredited');
    await logAuditEvent(org, id, { old_status: 'PENDING', new_status: 'ACCREDITED', certificate_number: certificateNumber });
    return { id, status: 'ACCREDITED', certificate_number: certificateNumber };
  }

  @Post('accreditations/:id/suspend')
  async suspend(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.reason) return { error: 'reason_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (current.rows[0].status !== 'ACCREDITED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'ACCREDITED' };
    }
    const suspendedUntil = new Date(Date.now() + NINETY_DAYS_MS).toISOString();
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'SUSPENDED_90_DAY', suspended_until = $1, updated_at = now()
       WHERE id = $2`,
      [suspendedUntil, id],
    );
    await writeStatusLog(org, id, 'ACCREDITED', 'SUSPENDED_90_DAY', body.reason);
    await logAuditEvent(org, id, { old_status: 'ACCREDITED', new_status: 'SUSPENDED_90_DAY', reason: body.reason });
    return { id, status: 'SUSPENDED_90_DAY', suspended_until: suspendedUntil, note: 'ETA 2019 s.46(3) 90-day immediate suspension' };
  }

  @Post('accreditations/:id/revoke')
  async revoke(
    @Param('id') id: string,
    @Body() body: { reason: string; notice_reference: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.reason || !body?.notice_reference) {
      return { error: 'reason_and_notice_reference_required', note: 'ETA 2019 s.46(1)-(2) notice and opportunity to respond' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM csp_accreditations WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (current.rowCount === 0) return { error: 'accreditation_not_found' };
    if (!['ACCREDITED', 'SUSPENDED_90_DAY'].includes(current.rows[0].status)) {
      return { error: 'invalid_transition', current_status: current.rows[0].status };
    }
    const fromStatus = current.rows[0].status;
    await getPool().query(
      `UPDATE csp_accreditations
       SET status = 'REVOKED', revoked_reason = $1, notice_reference = $2, updated_at = now()
       WHERE id = $3`,
      [body.reason, body.notice_reference, id],
    );
    await writeStatusLog(org, id, fromStatus, 'REVOKED', body.reason);
    await logAuditEvent(org, id, { old_status: fromStatus, new_status: 'REVOKED', reason: body.reason, notice_reference: body.notice_reference });
    return { id, status: 'REVOKED' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(3041, '0.0.0.0');
  console.log('pki-service listening on 3041');
}
bootstrap();
