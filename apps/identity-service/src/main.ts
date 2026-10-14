import { corsOptions, enforceBootGuard } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Query, Module } from '@nestjs/common';
import { randomUUID, randomBytes, scryptSync, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { headerTrustAllowed, requirePlatformAdmin, policyFromRows, resolveExpiry, rotationExpiry, checkScope, breakGlassPolicyFromRows, grantExpiry, grantActive, mayDecide } from '@buffrsandbox/auth';

// Roles requiring MFA are a static policy rule, not data — not a type_definition row.
const MFA_REQUIRED_ROLES = ['PLATFORM_ADMIN', 'HOST_OPS', 'REGULATOR'];
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

// Same scrypt-based pattern already used for oauth_clients.client_secret_hash in
// open-banking-service — real auth against the permission model users.password_hash
// already had (0002_organizations.sql), not a new credential design.
function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 64).toString('hex');
  return candidate === hash;
}

function sha256(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

// A2/A8: fintech machine-to-machine credential type, distinct from human sessions
// above — a bare secret token (no username/password exchange, no MFA), hashed the
// same way as session tokens. `bs_` prefix + a visible key_prefix let a caller
// recognize a leaked key in logs without ever storing the secret itself.
function generateApiKey(): { token: string; prefix: string; hash: string } {
  const token = `bs_${randomBytes(24).toString('base64url')}`;
  return { token, prefix: token.slice(0, 10), hash: sha256(token) };
}

async function loadKeyPolicy(pool: ReturnType<typeof getPool>) {
  const { rows } = await pool.query(
    `SELECT code, metadata FROM type_definition WHERE domain = 'api_key_policy' AND active = true`,
  );
  return policyFromRows(rows);
}

/** The caller, from a verified Bearer session when there is one. Header values count only in
 *  header-trust demo mode, never when SANDBOX_ALLOW_HEADER_TRUST is not true. */
async function callerOf(pool: ReturnType<typeof getPool>, auth?: string, headerUser?: string, headerRole?: string): Promise<{ userId: string; role: string; verified: boolean } | null> {
  if (auth && auth.startsWith('Bearer ')) {
    const { rows } = await pool.query(
      `SELECT s.user_id, u.role FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.deleted_at IS NULL`,
      [sha256(auth.slice('Bearer '.length))],
    );
    return rows.length ? { userId: rows[0].user_id, role: rows[0].role, verified: true } : null;
  }
  if (headerTrustAllowed() && headerUser) {
    return { userId: headerUser, role: headerRole || '', verified: false };
  }
  return null;
}

async function loadBreakGlassPolicy(pool: ReturnType<typeof getPool>) {
  const { rows } = await pool.query(`SELECT code, metadata FROM type_definition WHERE domain = 'break_glass_policy' AND active = true`);
  return breakGlassPolicyFromRows(rows);
}

async function activeGrant(pool: ReturnType<typeof getPool>, orgId: string, userId: string) {
  const { rows } = await pool.query(
    `SELECT id, status, expires_at FROM break_glass_grant
     WHERE org_id = $1 AND requested_by_user_id = $2 AND status = 'APPROVED' AND deleted_at IS NULL
     ORDER BY expires_at DESC LIMIT 1`,
    [orgId, userId],
  );
  const g = rows[0];
  return g && grantActive({ status: g.status, expiresAt: g.expires_at ? new Date(g.expires_at) : null }, new Date()) ? g : null;
}

async function logGrant(pool: ReturnType<typeof getPool>, orgId: string, grantId: string, oldS: string | null, newS: string, reason: string | null, userId: string | null) {
  await pool.query(
    `INSERT INTO break_glass_grant_status_log (status_log_id, org_id, grant_id, old_status, new_status, reason, changed_by_user_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [randomUUID(), orgId, grantId, oldS, newS, reason, userId],
  );
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'identity-service', port: 3001 };
  }

  @Get('orgs')
  async listOrgs() {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT org_id, name, slug, org_type, status, is_operator
       FROM organizations WHERE deleted_at IS NULL ORDER BY name`,
    );
    return { orgs: rows };
  }

  @Get('orgs/:id')
  async orgDetail(@Param('id') id: string) {
    const pool = getPool();
    const org = await pool.query(`SELECT * FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [id]);
    if (org.rowCount === 0) {
      return { error: 'org_not_found' };
    }
    const members = await pool.query(
      `SELECT om.user_id, om.member_role, u.display_name, u.email
       FROM organization_members om JOIN users u ON u.id = om.user_id
       WHERE om.org_id = $1 AND om.deleted_at IS NULL`,
      [id],
    );
    return { ...org.rows[0], members: members.rows };
  }

  @Post('orgs')
  async createOrg(@Body() body: { name: string; slug: string; org_type: string }) {
    const pool = getPool();
    const validType = await pool.query(
      `SELECT 1 FROM type_definition WHERE domain = 'organization_type' AND code = $1 AND active = true`,
      [body.org_type],
    );
    if (validType.rowCount === 0) {
      return { error: 'invalid_org_type', code: body.org_type };
    }
    const orgId = randomUUID();
    await pool.query(
      `INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator)
       VALUES ($1, $2, $3, $4, 'ACTIVE', false)`,
      [orgId, body.name, body.slug, body.org_type],
    );
    await pool.query(
      `INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason)
       VALUES ($1, $2, NULL, 'ACTIVE', 'created')`,
      [randomUUID(), orgId],
    );
    return { org_id: orgId, name: body.name, slug: body.slug, org_type: body.org_type, status: 'ACTIVE' };
  }

  @Get('me')
  async me(@Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    if (!userId) {
      return { org_id: orgId || null, user_id: null, memberships: [], mfa_required_roles: MFA_REQUIRED_ROLES };
    }
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT om.org_id, om.member_role, o.name AS org_name, o.org_type
       FROM organization_members om JOIN organizations o ON o.org_id = om.org_id
       WHERE om.user_id = $1 AND om.deleted_at IS NULL`,
      [userId],
    );
    return { org_id: orgId || null, user_id: userId, memberships: rows, mfa_required_roles: MFA_REQUIRED_ROLES };
  }

  /** T138 — offboarding export: a JSON dump of the org's own data this service
   *  owns (org record, members, API keys metadata — never key secrets). Formal
   *  closure is a separate step: transition the org to SUSPENDED/CLOSED via its
   *  existing status log, same as any other status change (never a hard delete). */
  /** The operator asks for access to one tenant's records, with a reason. Nothing opens until the tenant approves. */
  @Post('break-glass')
  async requestBreakGlass(@Body() body: { org_id: string; reason: string }, @Headers('authorization') auth?: string, @Headers('x-member-role') hRole?: string, @Headers('x-user-id') hUser?: string) {
    const pool = getPool();
    const who = await callerOf(pool, auth, hUser, hRole);
    if (!who || !requirePlatformAdmin(who.role)) {
      return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    }
    const userId = who.userId;
    if (!body.org_id || !body.reason || !body.reason.trim()) {
      return { error: 'org_id_and_reason_required' };
    }
    const org = await pool.query(`SELECT 1 FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [body.org_id]);
    if (org.rowCount === 0) {
      return { error: 'org_not_found' };
    }
    const id = randomUUID();
    await pool.query(`INSERT INTO break_glass_grant (id, org_id, requested_by_user_id, reason) VALUES ($1, $2, $3, $4)`, [id, body.org_id, userId, body.reason]);
    await logGrant(pool, body.org_id, id, null, 'REQUESTED', body.reason, userId);
    return { id, org_id: body.org_id, status: 'REQUESTED' };
  }

  @Get('break-glass')
  async listBreakGlass(@Headers('x-org-id') orgId?: string) {
    const { rows } = await getPool().query(
      `SELECT id, org_id, requested_by_user_id, reason, status, decided_by_user_id, decided_at, expires_at, created_at
       FROM break_glass_grant WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 100`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { grants: rows };
  }

  /** The tenant's own account holder decides. The requester never decides their own request. */
  @Post('break-glass/:id/:decision')
  async decideBreakGlass(@Param('id') id: string, @Param('decision') decision: string, @Body() body: { reason?: string }, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string) {
    if (!['approve', 'deny', 'revoke'].includes(decision)) {
      return { error: 'unknown_decision' };
    }
    const pool = getPool();
    const cur = await pool.query(`SELECT org_id, requested_by_user_id, status FROM break_glass_grant WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (cur.rowCount === 0) {
      return { error: 'grant_not_found' };
    }
    const g = cur.rows[0];
    const expected = decision === 'revoke' ? 'APPROVED' : 'REQUESTED';
    if (g.status !== expected) {
      return { error: 'invalid_state', expected, current: g.status };
    }
    const who = await callerOf(pool, auth, hUser);
    if (!who) {
      return { error: 'unauthorized' };
    }
    const userId = who.userId;
    const policy = await loadBreakGlassPolicy(pool);
    const mem = await pool.query(`SELECT member_role FROM organization_members WHERE org_id = $1 AND user_id = $2 AND deleted_at IS NULL`, [g.org_id, userId]);
    const isRequester = g.requested_by_user_id === userId;
    if (decision === 'revoke' && isRequester) {
      // The requester may always give access back.
    } else {
      const ok = mayDecide(g.requested_by_user_id, userId, mem.rows[0]?.member_role ?? null, policy);
      if (!ok.ok) {
        return { error: ok.error };
      }
    }
    const next = decision === 'approve' ? 'APPROVED' : decision === 'deny' ? 'DENIED' : 'REVOKED';
    const expiresAt = next === 'APPROVED' ? grantExpiry(new Date(), policy) : null;
    await logGrant(pool, g.org_id, id, g.status, next, body?.reason || null, userId);
    await pool.query(
      `UPDATE break_glass_grant SET status = $2, decided_by_user_id = $3, decided_at = now(), expires_at = COALESCE($4, expires_at), updated_at = now() WHERE id = $1`,
      [id, next, userId, expiresAt],
    );
    return { id, status: next, expires_at: expiresAt };
  }

  @Get('break-glass-check')
  async checkBreakGlass(@Query('org_id') orgId?: string, @Query('user_id') userId?: string) {
    if (!orgId || !userId) {
      return { error: 'org_id_and_user_id_required' };
    }
    const g = await activeGrant(getPool(), orgId, userId);
    return { active: !!g, grant_id: g?.id ?? null, expires_at: g?.expires_at ?? null };
  }

  @Get('orgs/:id/export')
  async exportOrg(
    @Param('id') id: string,
    @Headers('authorization') auth?: string,
    @Headers('x-member-role') memberRole?: string,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    // T137/X160 — this endpoint existed with no access control beyond "can reach
    // the service"; the audit trail below (org_export_artifacts) already made
    // sense to add, but the actual gate was missing until now.
    const pool = getPool();
    const who = await callerOf(pool, auth, headerUserId, memberRole);
    if (!who || !requirePlatformAdmin(who.role)) {
      return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    }
    const requestedByUserId = who.userId;
    // The operator reaches another tenant's records through an approved, unexpired grant only.
    if (id !== PLATFORM_OPERATOR_ORG_ID && !(requestedByUserId && (await activeGrant(pool, id, requestedByUserId)))) {
      return { error: 'break_glass_required', detail: 'An approved, unexpired break-glass grant for this tenant is required' };
    }
    const org = await pool.query(`SELECT * FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [id]);
    if (org.rowCount === 0) {
      return { error: 'org_not_found' };
    }
    const [members, apiKeys, statusLog] = await Promise.all([
      pool.query(
        `SELECT om.user_id, om.member_role, u.display_name, u.email
         FROM organization_members om JOIN users u ON u.id = om.user_id
         WHERE om.org_id = $1 AND om.deleted_at IS NULL`,
        [id],
      ),
      pool.query(
        `SELECT id, label, key_prefix, status, last_used_at, created_at FROM api_keys
         WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at`,
        [id],
      ),
      pool.query(
        `SELECT old_status, new_status, reason, changed_at FROM organization_status_log
         WHERE org_id = $1 ORDER BY changed_at`,
        [id],
      ),
    ]);
    const bundle = {
      exported_at: new Date().toISOString(),
      organization: org.rows[0],
      members: members.rows,
      api_keys: apiKeys.rows,
      status_history: statusLog.rows,
      note: 'Identity-service data only — application/regulatory/workspace data lives in their owning services and is not included here.',
    };
    const contentHash = createHash('sha256').update(JSON.stringify(bundle)).digest('hex');
    await pool.query(
      `INSERT INTO org_export_artifacts (id, org_id, requested_by_user_id, content_hash)
       VALUES ($1, $2, $3, $4)`,
      [randomUUID(), id, requestedByUserId || null, contentHash],
    );
    return { ...bundle, content_hash: `sha256:${contentHash}` };
  }

  @Post('mfa/challenge')
  mfaChallenge(@Body() body: { user_id?: string }) {
    // No MFA provider is configured in this sandbox — fixed-shape stub response by design.
    return { challenge_id: randomUUID(), user_id: body.user_id, status: 'PENDING' };
  }

  @Post('users')
  async createUser(@Body() body: { email: string; display_name: string; password: string; role?: string }) {
    const pool = getPool();
    const existing = await pool.query(`SELECT 1 FROM users WHERE email = $1 AND deleted_at IS NULL`, [body.email]);
    if (existing.rowCount && existing.rowCount > 0) {
      return { error: 'email_already_registered' };
    }
    const id = randomUUID();
    await pool.query(
      `INSERT INTO users (id, email, display_name, role, password_hash)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, body.email, body.display_name, body.role || 'INNOVATOR_USER', hashPassword(body.password)],
    );
    return { id, email: body.email, display_name: body.display_name, role: body.role || 'INNOVATOR_USER' };
  }

  @Post('sessions')
  async login(@Body() body: { email: string; password: string }) {
    const pool = getPool();
    const user = await pool.query(
      `SELECT id, password_hash, role FROM users WHERE email = $1 AND deleted_at IS NULL`,
      [body.email],
    );
    if (user.rowCount === 0 || !user.rows[0].password_hash || !verifyPassword(body.password, user.rows[0].password_hash)) {
      return { error: 'invalid_credentials' };
    }
    const token = randomBytes(32).toString('base64url');
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await pool.query(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [sessionId, user.rows[0].id, sha256(token), expiresAt],
    );
    return { token, user_id: user.rows[0].id, role: user.rows[0].role, expires_at: expiresAt.toISOString() };
  }

  /** Called by the gateway (and any service that wants to verify a bearer token
   *  directly) to turn a session token into a trusted user_id. */
  @Get('sessions/verify')
  async verifySession(@Headers('authorization') auth?: string) {
    if (!auth || !auth.startsWith('Bearer ')) {
      return { error: 'unauthorized' };
    }
    const token = auth.slice('Bearer '.length);
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT s.user_id, u.email, u.display_name, u.role
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.deleted_at IS NULL`,
      [sha256(token)],
    );
    if (rows.length === 0) {
      return { error: 'invalid_or_expired_session' };
    }
    const userId = rows[0].user_id as string;
    const memberships = await pool.query(
      `SELECT om.org_id, om.member_role, o.org_type
       FROM organization_members om
       JOIN organizations o ON o.org_id = om.org_id
       WHERE om.user_id = $1 AND om.deleted_at IS NULL AND o.deleted_at IS NULL`,
      [userId],
    );
    return {
      user_id: userId,
      email: rows[0].email,
      display_name: rows[0].display_name,
      role: rows[0].role,
      memberships: memberships.rows,
    };
  }

  /** A2/A8 — M2M credential issuance. The raw token is returned exactly once.
   *  A key expires by default (policy row) and may be scoped to one workspace and its datasets. */
  @Post('api-keys')
  async createApiKey(
    @Body() body: { label: string; expires_at?: string; workspace_id?: string; dataset_codes?: string[] },
    @Headers('x-org-id') orgId?: string,
    @Headers('x-user-id') userId?: string,
  ) {
    if (!body.label) {
      return { error: 'label_required' };
    }
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const expiry = resolveExpiry(new Date(), body.expires_at, await loadKeyPolicy(pool));
    if ('error' in expiry) {
      return { error: expiry.error };
    }
    if (body.workspace_id) {
      const ws = await pool.query(`SELECT 1 FROM workspaces WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [body.workspace_id, org]);
      if (ws.rowCount === 0) {
        return { error: 'workspace_not_found_in_org' };
      }
    }
    const { token, prefix, hash } = generateApiKey();
    const id = randomUUID();
    await this.insertKey(pool, { id, org, label: body.label, hash, prefix, userId, expiresAt: expiry.expiresAt, workspaceId: body.workspace_id, datasets: body.dataset_codes || [], reason: 'created' });
    return { id, org_id: org, label: body.label, key_prefix: prefix, token, expires_at: expiry.expiresAt, workspace_id: body.workspace_id || null, dataset_codes: body.dataset_codes || [], note: 'Store this now — it is not shown again' };
  }

  private async insertKey(
    pool: ReturnType<typeof getPool>,
    k: { id: string; org: string; label: string; hash: string; prefix: string; userId?: string; expiresAt: Date; workspaceId?: string | null; datasets: string[]; reason: string; rotatedFrom?: string },
  ) {
    await pool.query(
      `INSERT INTO api_keys (id, org_id, label, key_hash, key_prefix, created_by_user_id, status, expires_at, workspace_id, rotated_from_key_id)
       VALUES ($1, $2, $3, $4, $5, $6, 'ACTIVE', $7, $8, $9)`,
      [k.id, k.org, k.label, k.hash, k.prefix, k.userId || null, k.expiresAt, k.workspaceId || null, k.rotatedFrom || null],
    );
    for (const code of k.datasets) {
      await pool.query(`INSERT INTO api_key_dataset (id, org_id, api_key_id, dataset_code) VALUES ($1, $2, $3, $4)`, [randomUUID(), k.org, k.id, code]);
    }
    await pool.query(
      `INSERT INTO api_key_status_log (status_log_id, org_id, api_key_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, NULL, 'ACTIVE', $4, $5)`,
      [randomUUID(), k.org, k.id, k.reason, k.userId || null],
    );
  }

  /** Rotation without downtime: a new key with the same scope is issued, and the old key
   *  stays valid for the grace period only, then lapses by expiry. */
  @Post('api-keys/:id/rotate')
  async rotateApiKey(@Param('id') id: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const pool = getPool();
    const cur = await pool.query(
      `SELECT id, org_id, label, status, expires_at, workspace_id FROM api_keys WHERE id = $1 AND deleted_at IS NULL`,
      [id],
    );
    if (cur.rowCount === 0) {
      return { error: 'api_key_not_found' };
    }
    const old = cur.rows[0];
    if (orgId && old.org_id !== orgId) {
      return { error: 'api_key_not_found' };
    }
    if (old.status !== 'ACTIVE') {
      return { error: 'invalid_state', expected: 'ACTIVE', current: old.status };
    }
    const policy = await loadKeyPolicy(pool);
    const now = new Date();
    const next = resolveExpiry(now, undefined, policy);
    if ('error' in next) {
      return { error: next.error };
    }
    const ds = await pool.query(`SELECT dataset_code FROM api_key_dataset WHERE api_key_id = $1 AND deleted_at IS NULL`, [id]);
    const { token, prefix, hash } = generateApiKey();
    const newId = randomUUID();
    await this.insertKey(pool, { id: newId, org: old.org_id, label: old.label, hash, prefix, userId, expiresAt: next.expiresAt, workspaceId: old.workspace_id, datasets: ds.rows.map((r: { dataset_code: string }) => r.dataset_code), reason: `rotated from ${id}`, rotatedFrom: id });
    const graceEnd = rotationExpiry(now, old.expires_at ? new Date(old.expires_at) : null, policy);
    await pool.query(
      `INSERT INTO api_key_status_log (status_log_id, org_id, api_key_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'ACTIVE', 'ROTATED', $4, $5)`,
      [randomUUID(), old.org_id, id, `replaced by ${newId}, valid until ${graceEnd.toISOString()}`, userId || null],
    );
    await pool.query(`UPDATE api_keys SET status = 'ROTATED', expires_at = $2 WHERE id = $1`, [id, graceEnd]);
    return { id: newId, rotated_from: id, key_prefix: prefix, token, expires_at: next.expiresAt, old_key_valid_until: graceEnd, note: 'Store this now — it is not shown again' };
  }

  @Get('api-keys')
  async listApiKeys(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, label, key_prefix, status, last_used_at, expires_at, created_at, workspace_id, rotated_from_key_id
       FROM api_keys WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { api_keys: rows };
  }

  @Post('api-keys/:id/revoke')
  async revokeApiKey(@Param('id') id: string, @Headers('x-user-id') userId?: string) {
    const pool = getPool();
    const current = await pool.query(`SELECT org_id, status FROM api_keys WHERE id = $1 AND deleted_at IS NULL`, [id]);
    if (current.rowCount === 0) {
      return { error: 'api_key_not_found' };
    }
    if (current.rows[0].status !== 'ACTIVE') {
      return { error: 'invalid_state', expected: 'ACTIVE', current: current.rows[0].status };
    }
    await pool.query(
      `INSERT INTO api_key_status_log (status_log_id, org_id, api_key_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, 'ACTIVE', 'REVOKED', 'revoked', $4)`,
      [randomUUID(), current.rows[0].org_id, id, userId || null],
    );
    await pool.query(`UPDATE api_keys SET status = 'REVOKED', revoked_at = now() WHERE id = $1`, [id]);
    return { id, status: 'REVOKED' };
  }

  /** Verifies a raw API key the same way sessions/verify verifies a session token —
   *  called by the gateway/services for M2M calls instead of a bearer session. */
  @Get('api-keys/verify')
  async verifyApiKey(
    @Headers('x-api-key') apiKey?: string,
    @Headers('x-workspace-id') workspaceId?: string,
    @Headers('x-dataset-code') dataset?: string,
  ) {
    if (!apiKey) {
      return { error: 'unauthorized' };
    }
    const pool = getPool();
    // A rotated key stays valid until its grace expiry, so ROTATED passes alongside ACTIVE.
    const { rows } = await pool.query(
      `SELECT id, org_id, label, workspace_id FROM api_keys
       WHERE key_hash = $1 AND status IN ('ACTIVE', 'ROTATED') AND deleted_at IS NULL
         AND (expires_at IS NULL OR expires_at > now())`,
      [sha256(apiKey)],
    );
    if (rows.length === 0) {
      return { error: 'invalid_or_revoked_api_key' };
    }
    const ds = await pool.query(`SELECT dataset_code FROM api_key_dataset WHERE api_key_id = $1 AND deleted_at IS NULL`, [rows[0].id]);
    const datasets = ds.rows.map((r: { dataset_code: string }) => r.dataset_code);
    const scope = checkScope({ workspaceId: rows[0].workspace_id, datasets }, { workspaceId, dataset });
    if (!scope.ok) {
      return { error: scope.error };
    }
    await pool.query(`UPDATE api_keys SET last_used_at = now() WHERE id = $1`, [rows[0].id]);
    return { api_key_id: rows[0].id, org_id: rows[0].org_id, label: rows[0].label, workspace_id: rows[0].workspace_id, dataset_codes: datasets, auth_method: 'api_key' };
  }

  @Post('sessions/revoke')
  async revokeSession(@Headers('authorization') auth?: string) {
    if (!auth || !auth.startsWith('Bearer ')) {
      return { error: 'unauthorized' };
    }
    const token = auth.slice('Bearer '.length);
    const pool = getPool();
    await pool.query(`UPDATE sessions SET revoked_at = now() WHERE token_hash = $1 AND revoked_at IS NULL`, [sha256(token)]);
    return { revoked: true };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

async function bootstrap() {
  enforceBootGuard('identity-service');
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors(corsOptions());
  const port = Number(process.env.PORT) || 3001;
  await app.listen(port, '0.0.0.0');
  console.log(`identity-service listening on ${port}`);
}
bootstrap();
