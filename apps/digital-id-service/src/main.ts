import { corsOptions, enforceBootGuard, serviceAuthHeaders } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { createTenantMiddleware } from '@buffrsandbox/auth';
import { createTraceMiddleware } from '@buffrsandbox/telemetry';

/**
 * Synthetic national digital-ID (e-KYC) verification simulator -- the
 * identity layer of the digital public infrastructure (DPI) stack. Distinct
 * from pki-service (CRAN Root CA / ETA 2019 signing-and-certificate trust
 * layer): this verifies a synthetic applicant against a synthetic document,
 * modeled after Namibia's Ministry of Home Affairs and Immigration
 * biometric e-ID rollout (targeted 2026). No real applicant data accepted --
 * document numbers are hashed before insert and never returned.
 * Owns: id_verification_requests, id_verification_status_log (0069).
 */
const SERVICE_NAME = 'digital-id-service';
const UPSTREAM_AUDIT = process.env.UPSTREAM_AUDIT || 'http://127.0.0.1:3012';
const DOCUMENT_TYPES = ['NAMIBIAN_E_ID', 'NAMIBIAN_ID_BOOK', 'PASSPORT', 'VOTER_CARD'];
const VERIFICATION_METHODS = ['DOCUMENT', 'BIOMETRIC', 'OTP'];
const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

function hashDocumentNumber(documentNumber: string) {
  return createHash('sha256').update(documentNumber).digest('hex');
}

/** Deterministic synthetic outcome: same document number always resolves the same way. */
function syntheticOutcome(documentNumberHash: string): 'VERIFIED' | 'REJECTED' {
  const lastByte = parseInt(documentNumberHash.slice(-2), 16);
  return lastByte % 10 === 0 ? 'REJECTED' : 'VERIFIED';
}

async function logAuditEvent(orgId: string, resourceId: string, payload: Record<string, unknown>) {
  try {
    await fetch(`${UPSTREAM_AUDIT}/events`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-org-id': orgId, ...serviceAuthHeaders() },
      body: JSON.stringify({
        event_type: 'ID_VERIFICATION_STATUS_CHANGE',
        resource_type: 'id_verification_request',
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
    `INSERT INTO id_verification_status_log
       (status_log_id, org_id, request_id, old_status, new_status, reason)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, requestId, oldStatus, newStatus, reason],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: SERVICE_NAME, port: 3047 };
  }

  @Post('verifications')
  async submit(
    @Body()
    body: {
      applicant_ref: string;
      full_name: string;
      document_type: string;
      document_number: string;
      method?: string;
    },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.applicant_ref || !body?.full_name || !body?.document_number) {
      return { error: 'applicant_ref_full_name_and_document_number_required' };
    }
    if (!DOCUMENT_TYPES.includes(body.document_type)) {
      return { error: 'invalid_document_type', valid: DOCUMENT_TYPES };
    }
    const method = body.method || 'DOCUMENT';
    if (!VERIFICATION_METHODS.includes(method)) {
      return { error: 'invalid_method', valid: VERIFICATION_METHODS };
    }
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const id = randomUUID();
    const documentNumberHash = hashDocumentNumber(body.document_number);
    const outcome = syntheticOutcome(documentNumberHash);
    const expiresAt = new Date(Date.now() + ONE_YEAR_MS).toISOString();

    await getPool().query(
      `INSERT INTO id_verification_requests
         (id, org_id, applicant_ref, full_name, document_type, document_number_hash, method,
          status, verified_at, rejected_reason, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        id,
        org,
        body.applicant_ref,
        body.full_name,
        body.document_type,
        documentNumberHash,
        method,
        outcome,
        outcome === 'VERIFIED' ? new Date().toISOString() : null,
        outcome === 'REJECTED' ? 'synthetic_verification_failed' : null,
        outcome === 'VERIFIED' ? expiresAt : null,
      ],
    );
    await writeStatusLog(org, id, null, 'SUBMITTED', 'application_submitted');
    await writeStatusLog(org, id, 'SUBMITTED', outcome, 'synthetic_verification');
    await logAuditEvent(org, id, { old_status: 'SUBMITTED', new_status: outcome });
    return { id, status: outcome, expires_at: outcome === 'VERIFIED' ? expiresAt : null };
  }

  @Get('verifications')
  async list(@Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, applicant_ref, full_name, document_type, method, status,
              verified_at, rejected_reason, expires_at, created_at
       FROM id_verification_requests
       WHERE org_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [org],
    );
    return { verifications: rows };
  }

  @Get('verifications/:id')
  async get(@Param('id') id: string, @Headers('x-org-id') orgId?: string) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT id, applicant_ref, full_name, document_type, method, status,
              verified_at, rejected_reason, expires_at, created_at, updated_at
       FROM id_verification_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'verification_not_found' };
    return rows[0];
  }

  /** Relying-party check (e.g. NBFI e-KYC) -- logs the check, never returns the document number. */
  @Get('verifications/:id/check')
  async check(
    @Param('id') id: string,
    @Headers('x-org-id') orgId?: string,
    @Headers('x-requester-ref') requesterRef?: string,
  ) {
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const { rows } = await getPool().query(
      `SELECT status, document_type, verified_at, expires_at
       FROM id_verification_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (rows.length === 0) return { error: 'verification_not_found' };
    const row = rows[0];
    await getPool().query(
      `INSERT INTO id_verification_checks (id, org_id, request_id, requester_ref, status_returned)
       VALUES ($1, $2, $3, $4, $5)`,
      [randomUUID(), org, id, requesterRef || null, row.status],
    );
    return {
      status: row.status,
      document_type: row.document_type,
      verified_at: row.verified_at,
      expires_at: row.expires_at,
    };
  }

  @Post('verifications/:id/revoke')
  async revoke(
    @Param('id') id: string,
    @Body() body: { reason: string },
    @Headers('x-org-id') orgId?: string,
  ) {
    if (!body?.reason) return { error: 'reason_required' };
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const current = await getPool().query(
      `SELECT status FROM id_verification_requests WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, org],
    );
    if (current.rowCount === 0) return { error: 'verification_not_found' };
    if (current.rows[0].status !== 'VERIFIED') {
      return { error: 'invalid_transition', current_status: current.rows[0].status, expected: 'VERIFIED' };
    }
    await getPool().query(
      `UPDATE id_verification_requests SET status = 'REVOKED', updated_at = now() WHERE id = $1`,
      [id],
    );
    await writeStatusLog(org, id, 'VERIFIED', 'REVOKED', body.reason);
    await logAuditEvent(org, id, { old_status: 'VERIFIED', new_status: 'REVOKED', reason: body.reason });
    return { id, status: 'REVOKED' };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('digital-id-service', ['SANDBOX_SERVICE_TOKEN']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(3047, '0.0.0.0');
  console.log('digital-id-service listening on 3047');
}
bootstrap();
