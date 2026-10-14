import { corsOptions, enforceBootGuard, serviceAuthHeaders } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * General-purpose consent / data-exchange simulator -- the DPI "data
 * exchange" layer (DigiLocker / Account Aggregator analogue). Distinct from
 * open-banking-service's AIS-scoped consent (account-information sharing
 * under PSD-3/4 only): this generalizes consent to any credential class
 * (identity document, verification result, tax certificate, land record)
 * so a subject can grant a relying-party org access, revoke it, and every
 * actual data share under that grant is recorded.
 * Owns: consent_records rows of type DATA_SHARE, consent_status_log, consent_data_shares (0070, merged into consent_records by 0108).
 * Canonical capability name: consent-service (docs/migrations/M3-1-consent-merge.md); the directory is renamed in M6.
 */
const SERVICE_NAME = 'consent-manager-service';
const UPSTREAM_AUDIT = process.env.UPSTREAM_AUDIT || 'http://127.0.0.1:3012';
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
];
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

async function logAuditEvent(orgId: string, resourceId: string, payload: Record<string, unknown>) {
  try {
    await fetch(`${UPSTREAM_AUDIT}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId, ...serviceAuthHeaders() },
      body: JSON.stringify({
        event_type: 'CONSENT_STATUS_CHANGE',
        resource_type: 'consent_request',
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
  requestId: string,
  oldStatus: string | null,
  newStatus: string,
  reason: string,
) {
  await getPool().query(
    `INSERT INTO consent_status_log
       (status_log_id, org_id, consent_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, requestId, oldStatus, newStatus, reason],
  );
}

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
        const r = await fetch(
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
    await getPool().query(
      `UPDATE consent_records
       SET status = 'GRANTED', decided_at = now(), expires_at = $1, updated_at = now()
       WHERE id = $2`,
      [expiresAt, id],
    );
    await writeStatusLog(org, id, 'REQUESTED', 'GRANTED', 'consent_granted');
    await logAuditEvent(org, id, {
      old_status: 'REQUESTED',
      new_status: 'GRANTED',
      diginam_evidence: diginamEvidence,
    });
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
    await getPool().query(
      `UPDATE consent_records
       SET status = 'DENIED', decided_at = now(), decided_reason = $1, updated_at = now()
       WHERE id = $2`,
      [body.reason, id],
    );
    await writeStatusLog(org, id, 'REQUESTED', 'DENIED', body.reason);
    await logAuditEvent(org, id, { old_status: 'REQUESTED', new_status: 'DENIED', reason: body.reason });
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
    await getPool().query(
      `UPDATE consent_records SET status = 'REVOKED', updated_at = now() WHERE id = $1`,
      [id],
    );
    await writeStatusLog(org, id, 'GRANTED', 'REVOKED', body.reason);
    await logAuditEvent(org, id, { old_status: 'GRANTED', new_status: 'REVOKED', reason: body.reason });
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
        const r = await fetch(`${UPSTREAM_DIGITAL_ID}/verifications/${body.shared_resource_ref}/check`, {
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

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('consent-manager-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(Number(process.env.PORT) || 3048, '0.0.0.0');
  console.log('consent-manager-service listening on 3048');
}
bootstrap();
