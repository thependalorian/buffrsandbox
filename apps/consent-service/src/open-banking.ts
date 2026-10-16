import { Body, Controller, ForbiddenException, Get, Headers, NotFoundException, Param, Post, BadRequestException, ConflictException, Query, Res } from '@nestjs/common';
import { isServiceCall, serviceJson } from '@buffrsandbox/auth';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { randomUUID } from 'node:crypto';
import { logAuditEvent, writeStatusLog } from './store';
import { issueReceipt, latestReceipt, renderPdf, verifyReceipt } from './receipts';

/**
 * Open banking consents. oidc-service owns the OAuth protocol and asks this service to create, authorise and revoke the
 * consent behind a grant; this service is the only writer of consent_records. The caller is always another service
 * (service token); the customer-facing revoke goes through POST /ob-consents/:id/revoke with a platform session.
 * The Namibian Open Banking Standards (section 9.5.3) cap a consent at 180 days; the cap is the configuration row open_banking_policy / MAX_CONSENT_DAYS.
 */
const UPSTREAM_OIDC = process.env.UPSTREAM_OIDC || 'http://127.0.0.1:3004';
const ORG = PLATFORM_OPERATOR_ORG_ID;
const SELECT = `SELECT id, status, institution_code, oauth_client_id, scopes, expires_at, authorized_at, sca_method_code, sca_verified_at, user_id, created_at
                FROM consent_records WHERE id = $1 AND org_id = $2 AND consent_type_code = 'OPEN_BANKING' AND deleted_at IS NULL`;

async function maxConsentDays(): Promise<number> {
  const { rows } = await getPool().query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'open_banking_policy' AND code = 'MAX_CONSENT_DAYS' AND active = true`);
  const n = Number(rows[0]?.v);
  return Number.isFinite(n) && n > 0 ? n : 180;
}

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
    const expiresAt = new Date(Date.now() + (await maxConsentDays()) * 86_400_000);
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

  /** oidc-service asks for the receipt right after the customer approves. */
  @Post(':id/receipt')
  async receipt(@Param('id') id: string, @Body() body: { user_id: string; locale?: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    serviceOnly(headers);
    if (!body?.user_id) throw new BadRequestException({ error: 'user_id_required' });
    const cur = await load(id);
    if (cur.status !== 'AUTHORIZED') throw new ConflictException({ error: 'consent_not_authorized', status: cur.status });
    return issueReceipt(cur, body.user_id, body.locale ?? 'en');
  }

  /** Ends consents past their expiry. Runs on a timer in this service and can be called by an operator job. */
  @Post('expire-due')
  async expire(@Headers() headers: Record<string, string | string[] | undefined> = {}) {
    serviceOnly(headers);
    return expireDueConsents();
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

  /** Issues (or re-issues, in another language) a signed receipt for a consent the customer approved. */
  @Post(':id/receipt')
  async issue(@Param('id') id: string, @Body() body: { locale?: string }, @Headers('x-user-id') userId?: string) {
    const cur = await this.mine(id, userId);
    if (cur.status === 'AWAITING_AUTHORIZATION' || !cur.authorized_at) throw new ConflictException({ error: 'consent_not_yet_approved' });
    return issueReceipt(cur, userId as string, body?.locale ?? 'en');
  }

  @Get(':id/receipt')
  async latest(@Param('id') id: string, @Headers('x-user-id') userId?: string) {
    await this.mine(id, userId);
    const row = await latestReceipt(id);
    if (!row) throw new NotFoundException({ error: 'receipt_not_found' });
    return { receipt_id: row.id, body: row.body, content_hash: row.content_hash, signature: row.signature, signing_key_version: row.signing_key_version, issued_at: row.created_at };
  }

  @Get(':id/receipt/verify')
  async check(@Param('id') id: string, @Headers('x-user-id') userId?: string) {
    await this.mine(id, userId);
    const row = await latestReceipt(id);
    if (!row) throw new NotFoundException({ error: 'receipt_not_found' });
    return verifyReceipt(row, id);
  }

  @Get(':id/receipt.pdf')
  async pdf(@Param('id') id: string, @Res() res: { setHeader: (k: string, v: string) => void; end: (b: Buffer) => void }, @Headers('x-user-id') userId?: string, @Query('download') download?: string) {
    await this.mine(id, userId);
    const row = await latestReceipt(id);
    if (!row) throw new NotFoundException({ error: 'receipt_not_found' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${download === '1' ? 'attachment' : 'inline'}; filename="consent-receipt-${id}.pdf"`);
    res.setHeader('Cache-Control', 'no-store');
    res.end(await renderPdf(row));
  }

  private async mine(id: string, userId?: string) {
    if (!userId) throw new ForbiddenException({ error: 'session_required' });
    const cur = await load(id);
    if (cur.user_id !== userId) throw new NotFoundException({ error: 'consent_not_found' });
    return cur;
  }

  @Post(':id/revoke')
  async revoke(@Param('id') id: string, @Body() body: { reason?: string }, @Headers('x-user-id') userId?: string) {
    if (!userId) throw new ForbiddenException({ error: 'session_required' });
    const cur = await load(id);
    if (cur.user_id !== userId) throw new NotFoundException({ error: 'consent_not_found' });
    return revokeConsent(id, body?.reason?.trim() || 'revoked by the customer', userId);
  }
}

/** AUTHORIZED open banking consents and GRANTED data-share consents past their expiry become EXPIRED; the grants behind them end. */
export async function expireDueConsents(): Promise<{ expired: string[] }> {
  const { rows } = await getPool().query(
    `SELECT id, consent_type_code, status FROM consent_records
     WHERE org_id = $1 AND deleted_at IS NULL AND expires_at IS NOT NULL AND expires_at <= now()
       AND ((consent_type_code = 'OPEN_BANKING' AND status = 'AUTHORIZED') OR (consent_type_code = 'DATA_SHARE' AND status = 'GRANTED'))
     LIMIT 200`,
    [ORG],
  );
  const expired: string[] = [];
  for (const c of rows) {
    await logAuditEvent(ORG, c.id, { old_status: c.status, new_status: 'EXPIRED', reason: 'past its expiry' });
    const moved = await getPool().query(`UPDATE consent_records SET status = 'EXPIRED', updated_at = now() WHERE id = $1 AND org_id = $2 AND status = $3 RETURNING id`, [c.id, ORG, c.status]);
    if (moved.rowCount === 0) continue;
    await writeStatusLog(ORG, c.id, c.status, 'EXPIRED', 'past its expiry');
    if (c.consent_type_code === 'OPEN_BANKING') {
      await serviceJson(`${UPSTREAM_OIDC}/internal/consents/${c.id}/tokens-revoked`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-org-id': ORG }, body: JSON.stringify({ reason: 'consent expired' }) });
    }
    expired.push(c.id);
  }
  return { expired };
}
