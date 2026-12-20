import { corsOptions, enforceBootGuard, serviceAuthHeaders, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { logAuditEvent, writeStatusLog } from './store';
import { expireDueConsents, OpenBankingConsentController, OpenBankingCustomerController } from './open-banking';
import { ScopeTextsController } from './scope-texts';

/**
 * General-purpose consent / data-exchange simulator -- the DPI "data
 * exchange" layer (DigiLocker / Account Aggregator analogue). Distinct from
 * oidc-service's AIS-scoped consent (account-information sharing
 * under PSD-3/4 only): this generalizes consent to any credential class
 * (identity document, verification result, tax certificate, land record)
 * so a subject can grant a relying-party org access, revoke it, and every
 * actual data share under that grant is recorded.
 * Owns: consent_records rows of type DATA_SHARE, consent_status_log, consent_data_shares (0070, merged into consent_records by 0108).
 * Also the only writer of OPEN_BANKING consent rows (internal/ob-consents, service token only): oidc-service asks, this service writes.
 */
const SERVICE_NAME = 'consent-service';
const UPSTREAM_DIGITAL_ID = process.env.UPSTREAM_DIGITAL_ID || 'http://127.0.0.1:3047';
const UPSTREAM_ESIGNATURES = process.env.UPSTREAM_ESIGNATURES || 'http://127.0.0.1:3043';
/** When true, GRANT on high-assurance scopes requires DigiNam ADVANCED/RECOGNISED evidence. */
const DIGINAM_EVIDENCE_REQUIRED = process.env.DIGINAM_EVIDENCE_REQUIRED === '1';
const HIGH_ASSURANCE_SCOPES = ['ID_VERIFICATION_RESULT', 'KYC_PROFILE', 'IDENTITY_DOCUMENT'];
const CONSENT_SCOPES = [
  'IDENTITY_DOCUMENT',
  'ID_VERIFICATION_RESULT',
  'TAX_CERTIFICATE',
  'LAND_RECORD',
  'KYC_PROFILE',
  'HEALTH_RECORD',
  'HEALTH_OBSERVATION',
  'HEALTH_CONDITION',
  'HEALTH_MEDICATION',
  'HEALTH_ALLERGY',
  'HEALTH_ENCOUNTER',
  'HEALTH_ALL',
];
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const HEALTH_SCOPES = ['HEALTH_RECORD', 'HEALTH_OBSERVATION', 'HEALTH_CONDITION', 'HEALTH_MEDICATION', 'HEALTH_ALLERGY', 'HEALTH_ENCOUNTER', 'HEALTH_ALL'];

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3048 };
  }

  @Post('consents')
  async request(
    @Body()
    body: {
      subject_ref: string;
      grantee_org_id: string;
      scope_code: string;
      purpose: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.subject_ref || !body?.grantee_org_id || !body?.purpose) {
      return { error: 'subject_ref_grantee_org_id_and_purpose_required' };
    }
    if (!CONSENT_SCOPES.includes(body.scope_code)) {
      return { error: 'invalid_scope_code', valid: CONSENT_SCOPES };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO consent_records
         (id, org_id, consent_type_code, subject_ref, grantee_org_id, scope_code, purpose, status, requested_at)
       VALUES ($1, $2, 'DATA_SHARE', $3, $4, $5, $6, 'REQUESTED', now())`,
      [id, org, body.subject_ref, body.grantee_org_id, body.scope_code, body.purpose],
    );
    await writeStatusLog(org, id, null, 'REQUESTED', 'consent_requested');
    return { id, status: 'REQUESTED' };
  }

  @Get('consents')
  async list(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, subject_ref, grantee_org_id, scope_code, purpose, status,
              requested_at, decided_at, expires_at, created_at
       FROM consent_records
       WHERE org_id = $1 AND consent_type_code = 'DATA_SHARE' AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [org],
    );
    return { consents: rows };
  }

  @Get('consents/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT * FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'DATA_SHARE' AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'consent_not_found' };
    return rows[0];
  }

  @Post('consents/:id/grant')
  async grant(
    @Param('id') id: string,
    @Body() body?: { electronic_signature_id?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status, scope_code FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'DATA_SHARE' AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'consent_not_found' };
    if (current.rows[0].status !== 'REQUESTED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'REQUESTED' };
    }

    const scope = String(current.rows[0].scope_code || '');
    const needsDiginam = DIGINAM_EVIDENCE_REQUIRED && HIGH_ASSURANCE_SCOPES.includes(scope);
    let diginamEvidence: Record<string, unknown> | null = null;
    if (needsDiginam || body?.electronic_signature_id) {
      if (!body?.electronic_signature_id) {
        return {
          error: 'diginam_evidence_required',
          note: 'High-assurance consent grant requires electronic_signature_id (ADVANCED/RECOGNISED)',
          scope_code: scope,
        };
      }
      // DigiNam level rules owned by esignature-service (unbundle) — not re-implemented here.
      try {
        const r = await serviceFetch(
          `${UPSTREAM_ESIGNATURES}/signatures/${body.electronic_signature_id}/evidence-check`,
          { headers: { 'x-org-id': org, 'x-requester-ref': `consent-grant:${id}` } },
        );
        const data = (await r.json()) as {
          ok?: boolean;
          evidence?: Record<string, unknown>;
          error?: string;
          [k: string]: unknown;
        };
        if (!r.ok || data.ok === false || data.error) {
          return data.error ? data : { error: 'diginam_signature_not_found' };
        }
        diginamEvidence = data.evidence || { electronic_signature_id: body.electronic_signature_id };
      } catch (e: unknown) {
        return {
          error: 'diginam_esignature_upstream_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        };
      }
    }

    const expiresAt = new Date(Date.now() + NINETY_DAYS_MS).toISOString();
    await logAuditEvent(org, id, {
      old_status: 'REQUESTED',
      new_status: 'GRANTED',
      diginam_evidence: diginamEvidence,
    });
    await getPool().query(
      `UPDATE consent_records
       SET status = 'GRANTED', decided_at = now(), expires_at = $1, updated_at = now()
       WHERE id = $2 AND org_id = $3`,
      [expiresAt, id, org],
    );
    await writeStatusLog(org, id, 'REQUESTED', 'GRANTED', 'consent_granted');
    return { id, status: 'GRANTED', expires_at: expiresAt, diginam_evidence: diginamEvidence };
  }

  @Post('consents/:id/deny')
  async deny(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.reason) return { error: 'reason_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'DATA_SHARE' AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'consent_not_found' };
    if (current.rows[0].status !== 'REQUESTED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'REQUESTED' };
    }
    await logAuditEvent(org, id, { old_status: 'REQUESTED', new_status: 'DENIED', reason: body.reason });
    await getPool().query(
      `UPDATE consent_records
       SET status = 'DENIED', decided_at = now(), decided_reason = $1, updated_at = now()
       WHERE id = $2 AND org_id = $3`,
      [body.reason, id, org],
    );
    await writeStatusLog(org, id, 'REQUESTED', 'DENIED', body.reason);
    return { id, status: 'DENIED' };
  }

  @Post('consents/:id/revoke')
  async revoke(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.reason) return { error: 'reason_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'DATA_SHARE' AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'consent_not_found' };
    if (current.rows[0].status !== 'GRANTED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'GRANTED' };
    }
    await logAuditEvent(org, id, { old_status: 'GRANTED', new_status: 'REVOKED', reason: body.reason });
    await getPool().query(
      `UPDATE consent_records SET status = 'REVOKED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await writeStatusLog(org, id, 'GRANTED', 'REVOKED', body.reason);
    return { id, status: 'REVOKED' };
  }

  /** Health-data consent: patient grants a grantee org access to a health scope.
   *  Canonical consent-service owns the grant state (DEC-30); health-data-service
   *  delegates create/grant/revoke/decision here and keeps only a local cache. */
  @Post('consents/health')
  async createHealthConsent(
    @Body()
    body: { patient_ref?: string; grantee_org_id?: string; scope_code?: string; purpose_code?: string; expires_at?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.patient_ref || !body?.grantee_org_id) {
      return { error: 'patient_ref_and_grantee_org_id_required' };
    }
    const scope = (body.scope_code || 'HEALTH_ALL').trim().toUpperCase();
    if (!HEALTH_SCOPES.includes(scope)) {
      return { error: 'invalid_health_scope', valid: HEALTH_SCOPES };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const expiresAt = body.expires_at || new Date(Date.now() + NINETY_DAYS_MS).toISOString();
    await getPool().query(
      `INSERT INTO consent_records
         (id, org_id, consent_type_code, subject_ref, grantee_org_id, scope_code, purpose, status, requested_at, decided_at, expires_at)
       VALUES ($1, $2, 'HEALTH_DATA', $3, $4, $5, $6, 'GRANTED', now(), now(), $7::timestamptz)`,
      [id, org, body.patient_ref.trim(), body.grantee_org_id, scope, body.purpose_code || 'CONTINUITY_OF_CARE', expiresAt],
    );
    await writeStatusLog(org, id, null, 'GRANTED', 'health_consent_granted');
    return { id, status: 'GRANTED', scope_code: scope, expires_at: expiresAt };
  }

  @Get('consents/health/decision')
  async healthConsentDecision(
    @Query('patient_ref') patientRef: string | undefined,
    @Query('grantee_org_id') granteeOrgId: string | undefined,
    @Query('scope_code') scopeCode: string | undefined,
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const scope = (scopeCode || 'HEALTH_ALL').trim().toUpperCase();
    const { rows } = await getPool().query(
      `SELECT id, status, expires_at FROM consent_records
       WHERE org_id = $1 AND consent_type_code = 'HEALTH_DATA'
         AND subject_ref = $2 AND grantee_org_id = $3 AND (scope_code = $4 OR scope_code = 'HEALTH_ALL')
         AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 1`,
      [org, patientRef, granteeOrgId, scope],
    );
    if (rows.length === 0) return { granted: false };
    const r = rows[0];
    const expired = r.expires_at && new Date(r.expires_at).getTime() < Date.now();
    const granted = r.status === 'GRANTED' && !expired;
    return { granted, id: r.id, status: r.status, expires_at: r.expires_at };
  }

  @Get('consents/health/:id')
  async getHealthConsent(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT * FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'HEALTH_DATA' AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'consent_not_found' };
    return rows[0];
  }

  @Post('consents/health/:id/revoke')
  async revokeHealthConsent(
    @Param('id') id: string,
    @Body() body: { reason?: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'HEALTH_DATA' AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'consent_not_found' };
    if (current.rows[0].status !== 'GRANTED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status };
    }
    const reason = body?.reason || 'revoked';
    await getPool().query(
      `UPDATE consent_records SET status = 'REVOKED', updated_at = now() WHERE id = $1 AND org_id = $2`,
      [id, org],
    );
    await writeStatusLog(org, id, 'GRANTED', 'REVOKED', reason);
    return { id, status: 'REVOKED' };
  }

  /** Records a data share under a GRANTED, unexpired consent.
   *  For scope ID_VERIFICATION_RESULT, pulls live status from digital-id-service
   *  (shared_resource_ref = verification request id) instead of trusting a free-text ref. */
  @Post('consents/:id/share')
  async share(
    @Param('id') id: string,
    @Body() body: { shared_resource_type: string; shared_resource_ref: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.shared_resource_type || !body?.shared_resource_ref) {
      return { error: 'shared_resource_type_and_shared_resource_ref_required' };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status, expires_at, scope_code FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'DATA_SHARE' AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'consent_not_found' };
    const row = current.rows[0];
    if (row.status !== 'GRANTED') {
      return { error: 'consent_not_granted', current_status: row.status };
    }
    if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
      return { error: 'consent_expired' };
    }

    let resolvedRef = body.shared_resource_ref;
    let digitalIdCheck: Record<string, unknown> | null = null;
    if (
      row.scope_code === 'ID_VERIFICATION_RESULT' ||
      body.shared_resource_type === 'ID_VERIFICATION_RESULT'
    ) {
      try {
        const r = await serviceFetch(`${UPSTREAM_DIGITAL_ID}/verifications/${body.shared_resource_ref}/check`, {
          headers: { 'x-org-id': org, 'x-requester-ref': `consent:${id}` },
        });
        const data = (await r.json()) as { status?: string; error?: string };
        if (!r.ok || data.error) {
          return {
            error: 'digital_id_verification_not_found',
            shared_resource_ref: body.shared_resource_ref,
          };
        }
        if (data.status !== 'VERIFIED') {
          return {
            error: 'digital_id_not_verified',
            status: data.status,
            shared_resource_ref: body.shared_resource_ref,
          };
        }
        digitalIdCheck = data;
        resolvedRef = body.shared_resource_ref;
      } catch (e: unknown) {
        return {
          error: 'digital_id_upstream_unavailable',
          detail: e instanceof Error ? e.message : String(e),
        };
      }
    }

    const shareId = randomUUID();
    await getPool().query(
      `INSERT INTO consent_data_shares (id, org_id, consent_id, shared_resource_type, shared_resource_ref)
       VALUES ($1, $2, $3, $4, $5)`,
      [shareId, org, id, body.shared_resource_type, resolvedRef],
    );
    return {
      id: shareId,
      consent_request_id: id,
      shared_at: new Date().toISOString(),
      digital_id_check: digitalIdCheck,
    };
  }

  @Get('consents/:id/shares')
  async shares(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, shared_resource_type, shared_resource_ref, shared_at
       FROM consent_data_shares WHERE consent_id = $1 AND org_id = $2
       ORDER BY shared_at DESC`,
      [id, org],
    );
    return { shares: rows };
  }
}

@Module({ controllers: [AppController, OpenBankingConsentController, OpenBankingCustomerController, ScopeTextsController] })
class AppModule {}

const logger = createLogger('consent-service');

async function bootstrap() {
  enforceBootGuard('consent-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'consent-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3048, '0.0.0.0');
  // Consents end on time even when nobody calls: sweep every ten minutes (CONSENT_EXPIRY_INTERVAL_MS=0 switches it off).
  const every = Number(process.env.CONSENT_EXPIRY_INTERVAL_MS ?? 600_000);
  if (every > 0) setInterval(() => expireDueConsents().catch((e) => logger.error('consent expiry sweep failed', { error: e instanceof Error ? e.message : String(e) })), every).unref();
  logger.info('listening', { port: Number(process.env.PORT) || 3048 });
}
bootstrap();
