import { Body, Controller, ForbiddenException, Get, Headers, NotFoundException, Param, Post, BadRequestException, ConflictException } from '@nestjs/common';
import { isServiceCall, serviceJson } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';
import { logAuditEvent, writeStatusLog } from './store';

/**
 * Open banking consents. oidc-service owns the OAuth protocol and asks this service to create, authorise and revoke the
 * consent behind a grant; this service is the only writer of consent_records. The caller is always another service
 * (service token); the customer-facing revoke goes through POST /ob-consents/:id/revoke with a platform session.
 * BoN PSD-1 caps a consent at 90 days.
 */
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const ORG = PLATFORM_OPERATOR_ORG_ID;
const SELECT = `SELECT id, status, institution_code, oauth_client_id, scopes, expires_at, authorized_at, sca_method_code, sca_verified_at, user_id, created_at
                FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'OPEN_BANKING' AND deleted_at IS NULL`;

function serviceOnly(headers: Record<string, string | string[] | undefined>) {
  if (!isServiceCall(headers)) throw new ForbiddenException({ error: 'service_call_required' });
}

async function load(id: string) {
  const { rows } = await getPool().query(SELECT, [id, ORG]);
  if (rows.length === 0) throw new NotFoundException({ error: 'consent_not_found' });
  return rows[0];
}

@Controller('internal/ob-consents')
export class OpenBankingConsentController {
  @Post()
  async create(@Body() body: { oauth_client_id: string; institution_code: string; scopes: string[] }, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    serviceOnly(headers);
    if (!body?.oauth_client_id || !body?.institution_code || !Array.isArray(body.scopes) || body.scopes.length === 0) {
      throw new BadRequestException({ error: 'oauth_client_id_institution_code_and_scopes_required' });
    }
    const id = randomUUID();
    await getPool().query(
      `INSERT INTO consent_records (id, org_id, consent_type_code, oauth_client_id, institution_code, scopes, status, requested_at)
       VALUES ($1, $2, 'OPEN_BANKING', $3, $4, $5::jsonb, 'AWAITING_AUTHORIZATION', now())`,
      [id, ORG, body.oauth_client_id, body.institution_code, JSON.stringify(body.scopes)],
    );
    await writeStatusLog(ORG, id, null, 'AWAITING_AUTHORIZATION', 'authorization_requested');
    return { id, status: 'AWAITING_AUTHORIZATION' };
  }

  @Get(':id')
  async get(@Param('id') id: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    serviceOnly(headers);
    return load(id);
  }

  /** The customer approved, with strong customer authentication. Audit first: if the audit write fails nothing changes. */
  @Post(':id/authorize')
  async authorize(
    @Param('id') id: string,
    @Body() body: { user_id: string; sca_method_code: string; sca_verified_at: string; scopes?: string[]; evidence?: Record<string, unknown> },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    serviceOnly(headers);
    if (!body?.user_id || !body?.sca_method_code || !body?.sca_verified_at) {
      throw new BadRequestException({ error: 'user_id_and_strong_customer_authentication_required' });
    }
    const method = await getPool().query(`SELECT 1 FROM type_definition WHERE domain = 'sca_method' AND code = $1 AND active = true`, [body.sca_method_code]);
    if (method.rowCount === 0) throw new BadRequestException({ error: 'invalid_sca_method', code: body.sca_method_code });
    const cur = await load(id);
    if (cur.status !== 'AWAITING_AUTHORIZATION') throw new ConflictException({ error: 'consent_not_awaiting_authorization', status: cur.status });
    const requested: string[] = Array.isArray(cur.scopes) ? cur.scopes : [];
    const approved = body.scopes ?? requested;
    if (approved.length === 0 || approved.some((s) => !requested.includes(s))) {
      throw new BadRequestException({ error: 'scopes_exceed_request', requested });
    }
    const expiresAt = new Date(Date.now() + NINETY_DAYS_MS);
    await logAuditEvent(ORG, id, { old_status: 'AWAITING_AUTHORIZATION', new_status: 'AUTHORIZED', sca_method_code: body.sca_method_code, user_id: body.user_id, evidence: body.evidence ?? null });
    await getPool().query(
      `UPDATE consent_records SET status = 'AUTHORIZED', authorized_at = now(), decided_at = now(), expires_at = $2, user_id = $3,
              scopes = $4::jsonb, sca_method_code = $5, sca_verified_at = $6, updated_at = now()
       WHERE id = $1 AND org_id = $7`,
      [id, expiresAt, body.user_id, JSON.stringify(approved), body.sca_method_code, body.sca_verified_at, ORG],
    );
    await writeStatusLog(ORG, id, 'AWAITING_AUTHORIZATION', 'AUTHORIZED', 'customer_authorized', body.user_id);
    return { id, status: 'AUTHORIZED', scopes: approved, expires_at: expiresAt.toISOString() };
  }

  @Post(':id/reject')
  async reject(@Param('id') id: string, @Body() body: { reason: string; user_id?: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    serviceOnly(headers);
    if (!body?.reason) throw new BadRequestException({ error: 'reason_required' });
    const cur = await load(id);
    if (cur.status !== 'AWAITING_AUTHORIZATION') throw new ConflictException({ error: 'consent_not_awaiting_authorization', status: cur.status });
    await logAuditEvent(ORG, id, { old_status: 'AWAITING_AUTHORIZATION', new_status: 'REJECTED', reason: body.reason });
    await getPool().query(`UPDATE consent_records SET status = 'REJECTED', decided_at = now(), decided_reason = $2, updated_at = now() WHERE id = $1 AND org_id = $3`, [id, body.reason, ORG]);
    await writeStatusLog(ORG, id, 'AWAITING_AUTHORIZATION', 'REJECTED', body.reason, body.user_id ?? null);
    return { id, status: 'REJECTED' };
  }

  /** Service-initiated revoke (token reuse detected, client removed). */
  @Post(':id/revoke')
  async revoke(@Param('id') id: string, @Body() body: { reason: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    serviceOnly(headers);
    return revokeConsent(id, body?.reason, null);
  }
}

/** Revokes an AUTHORIZED consent and tells oidc-service to end the grants behind it. */
async function revokeConsent(id: string, reason: string | undefined, userId: string | null) {
  if (!reason) throw new BadRequestException({ error: 'reason_required' });
  const cur = await load(id);
  if (cur.status !== 'AUTHORIZED') throw new ConflictException({ error: 'consent_not_authorized', status: cur.status });
  await logAuditEvent(ORG, id, { old_status: 'AUTHORIZED', new_status: 'REVOKED', reason, user_id: userId });
  await getPool().query(`UPDATE consent_records SET status = 'REVOKED', decided_at = now(), decided_reason = $2, updated_at = now() WHERE id = $1 AND org_id = $3`, [id, reason, ORG]);
  await writeStatusLog(ORG, id, 'AUTHORIZED', 'REVOKED', reason, userId);
  const ended = await serviceJson(`${UPSTREAM_OIDC}/internal/consents/${id}/tokens-revoked`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-org-id': ORG },
    body: JSON.stringify({ reason }),
  });
  return { id, status: 'REVOKED', tokens_ended: ended.ok };
}

/** What the customer sees and can do with the open banking consents they approved. */
@Controller('ob-consents')
export class OpenBankingCustomerController {
  @Get()
  async list(@Headers('x-user-id') userId?: string) {
    if (!userId) throw new ForbiddenException({ error: 'session_required' });
    const { rows } = await getPool().query(
      `SELECT id, status, institution_code, oauth_client_id, scopes, expires_at, authorized_at, sca_method_code
       FROM consent_records
       WHERE org_id = $1 AND consent_type_code = 'OPEN_BANKING' AND user_id = $2 AND deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 200`,
      [ORG, userId],
    );
    return { consents: rows };
  }

  @Post(':id/revoke')
  async revoke(@Param('id') id: string, @Body() body: { reason?: string }, @Headers('x-user-id') userId?: string) {
    if (!userId) throw new ForbiddenException({ error: 'session_required' });
    const cur = await load(id);
    if (cur.user_id !== userId) throw new NotFoundException({ error: 'consent_not_found' });
    return revokeConsent(id, body?.reason?.trim() || 'revoked by the customer', userId);
  }
}
