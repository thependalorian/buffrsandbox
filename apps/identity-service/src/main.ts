import { corsOptions, enforceBootGuard, FailureThrottle, isServiceCall, serviceAuthHeaders, serviceFetch, DatabaseErrorFilter } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { createLogger } from '@buffrsandbox/telemetry';
import { NestFactory } from '@nestjs/core';
import { BadRequestException, ConflictException, Controller, ForbiddenException, Get, HttpException, HttpStatus, Module, NotFoundException, Post, Put, Body, Param, Headers, Query, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { headerTrustAllowed, requirePlatformAdmin, policyFromRows, renewalDue, resolveExpiry, rotationExpiry, checkScope, breakGlassPolicyFromRows, grantExpiry, grantActive, mayDecide, mfaRequiredForRole, MFA_REQUIRED_ROLES, parseMfaKey, generateTotpSecret, encryptSecret, decryptSecret, verifyTotp, stepUpSatisfied, DEFAULT_STEP_UP_MINUTES, hashPassword, verifyPassword } from '@buffrsandbox/auth';

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 12;
/** Failed sign-ins allowed per typed account name inside the window, then refused with 429 (standard AB-1, PW-3). Per instance, see the shortcut note in login-throttle.ts. */
const loginThrottle = new FailureThrottle(Number(process.env.LOGIN_FAILURE_LIMIT ?? 10), Number(process.env.LOGIN_FAILURE_WINDOW_SECONDS ?? 900));

/** Self-registrations allowed per source address per window, then refused with 429. Per instance, like the sign-in throttle. */
const registrationThrottle = new FailureThrottle(Number(process.env.REGISTRATION_LIMIT ?? 20), Number(process.env.REGISTRATION_WINDOW_SECONDS ?? 3600));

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

type Caller = { userId: string; role: string; verified: boolean; mfaVerifiedAt: Date | null };
type Pool = ReturnType<typeof getPool>;

// Compared against when no user matches, so a missing account and a wrong password take the same time.
const TIMING_DUMMY_HASH: Promise<string> = hashPassword('timing-equaliser-not-a-credential');

/** The caller, from a verified Bearer session when there is one. A session for a role that must use
 *  MFA counts only after MFA was verified, unless `allowMfaPending` (the MFA routes themselves).
 *  Header values count only in header-trust demo mode, never when SANDBOX_ALLOW_HEADER_TRUST is not true. */
async function callerOf(pool: Pool, auth?: string, headerUser?: string, headerRole?: string, opts: { allowMfaPending?: boolean } = {}): Promise<Caller | null> {
  if (auth && auth.startsWith('Bearer ')) {
    const { rows } = await pool.query(
      `SELECT s.user_id, u.role, s.mfa_verified_at FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.deleted_at IS NULL`,
      [sha256(auth.slice('Bearer '.length))],
    );
    if (rows.length === 0) return null;
    const mfaVerifiedAt = rows[0].mfa_verified_at ? new Date(rows[0].mfa_verified_at) : null;
    if (mfaRequiredForRole(rows[0].role) && !mfaVerifiedAt && !opts.allowMfaPending) return null;
    return { userId: rows[0].user_id, role: rows[0].role, verified: true, mfaVerifiedAt };
  }
  if (headerTrustAllowed() && headerUser) {
    return { userId: headerUser, role: headerRole || '', verified: false, mfaVerifiedAt: null };
  }
  return null;
}

/** 401 unless there is a caller. */
async function requireCaller(pool: Pool, auth?: string, headerUser?: string, headerRole?: string, opts: { allowMfaPending?: boolean } = {}): Promise<Caller> {
  const who = await callerOf(pool, auth, headerUser, headerRole, opts);
  if (!who) throw new UnauthorizedException({ error: 'unauthorized' });
  return who;
}

async function mfaPolicyValue(pool: Pool, code: string, fallback: number): Promise<number> {
  const { rows } = await pool.query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'mfa_policy' AND code = $1 AND active = true`, [code]);
  const n = Number(rows[0]?.v);
  return Number.isFinite(n) ? n : fallback;
}

/** 403 unless MFA was verified inside the step-up window. A header-trust demo caller has no session to step up. */
async function requireStepUp(pool: Pool, who: Caller): Promise<void> {
  if (!who.verified) return;
  const windowMinutes = await mfaPolicyValue(pool, 'STEP_UP_WINDOW_MINUTES', DEFAULT_STEP_UP_MINUTES);
  if (!stepUpSatisfied(who.mfaVerifiedAt, new Date(), windowMinutes)) {
    throw new ForbiddenException({ error: 'mfa_step_up_required', detail: `verify MFA within the last ${windowMinutes} minutes` });
  }
}

async function memberRoleIn(pool: Pool, orgId: string, userId: string): Promise<string | null> {
  const { rows } = await pool.query(`SELECT member_role FROM organization_members WHERE org_id = $1 AND user_id = $2 AND deleted_at IS NULL`, [orgId, userId]);
  return rows[0]?.member_role ?? null;
}

/** The organisation a request acts in. The header org must be one the caller belongs to; managing needs OWNER or ADMIN. */
async function orgScope(pool: Pool, who: Caller, headerOrg: string | undefined, needManage: boolean): Promise<string> {
  if (!who.verified) return headerOrg || PLATFORM_OPERATOR_ORG_ID; // header-trust demo only
  let org = headerOrg;
  let role: string | null = null;
  if (org) {
    role = await memberRoleIn(pool, org, who.userId);
  } else {
    const { rows } = await pool.query(`SELECT org_id, member_role FROM organization_members WHERE user_id = $1 AND deleted_at IS NULL ORDER BY org_id LIMIT 1`, [who.userId]);
    org = rows[0]?.org_id;
    role = rows[0]?.member_role ?? null;
  }
  if (!org || !role) throw new ForbiddenException({ error: 'org_not_in_memberships' });
  if (needManage && !['OWNER', 'ADMIN'].includes(role)) throw new ForbiddenException({ error: 'role_not_permitted', detail: 'OWNER or ADMIN member role required' });
  return org;
}

function mfaKey(): Buffer {
  try {
    return parseMfaKey(process.env.MFA_ENCRYPTION_KEY);
  } catch {
    throw new ServiceUnavailableException({ error: 'mfa_not_configured' });
  }
}

const UPSTREAM_WORKSPACES = process.env.UPSTREAM_WORKSPACES || 'http://127.0.0.1:3010';

/** Ask workspace-service, the owner of workspaces, whether a workspace exists in an organisation. null = could not ask. */
async function workspaceExistsInOrg(orgId: string, workspaceId: string): Promise<boolean | null> {
  try {
    const r = await serviceFetch(`${UPSTREAM_WORKSPACES}/internal/orgs/${encodeURIComponent(orgId)}/workspaces/${encodeURIComponent(workspaceId)}`, { headers: serviceAuthHeaders() });
    if (!r.ok) return null;
    return ((await r.json()) as { exists?: boolean }).exists === true;
  } catch {
    return null;
  }
}

async function loadBreakGlassPolicy(pool: ReturnType<typeof getPool>) {
  const { rows } = await pool.query(`SELECT code, metadata FROM type_definition WHERE domain = 'access_grant_policy' AND active = true`);
  return breakGlassPolicyFromRows(rows);
}

async function activeGrant(pool: ReturnType<typeof getPool>, orgId: string, userId: string) {
  const { rows } = await pool.query(
    `SELECT id, status, expires_at FROM access_grants
     WHERE org_id = $1 AND grantee_user_id = $2 AND grant_type_code = 'BREAK_GLASS' AND status = 'APPROVED' AND deleted_at IS NULL
     ORDER BY expires_at DESC LIMIT 1`,
    [orgId, userId],
  );
  const g = rows[0];
  return g && grantActive({ status: g.status, expiresAt: g.expires_at ? new Date(g.expires_at) : null }, new Date()) ? g : null;
}

async function logGrant(pool: ReturnType<typeof getPool>, orgId: string, grantId: string, oldS: string | null, newS: string, reason: string | null, userId: string | null) {
  await pool.query(
    `INSERT INTO access_grant_status_log (status_log_id, org_id, access_grant_id, old_status, new_status, reason, changed_by_user_id)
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

  /** Platform admins see every organisation. Everyone else sees only the organisations they belong to. */
  @Get('orgs')
  async listOrgs(@Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const all = requirePlatformAdmin(who.role);
    const { rows } = await pool.query(
      `SELECT o.org_id, o.name, o.slug, o.org_type, o.status, o.is_operator
       FROM organizations o
       WHERE o.deleted_at IS NULL
         AND ($1::boolean OR EXISTS (SELECT 1 FROM organization_members om
                                     WHERE om.org_id = o.org_id AND om.user_id = $2 AND om.deleted_at IS NULL))
       ORDER BY o.name`,
      [all, who.userId],
    );
    return { orgs: rows };
  }

  /** Members and their emails: visible to members of the organisation, and to a platform admin of the
   *  operator organisation. Another tenant's members need an approved break-glass grant. */
  @Get('orgs/:id')
  async orgDetail(@Param('id') id: string, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    if (who.verified) {
      const member = await memberRoleIn(pool, id, who.userId);
      const operatorAccess = requirePlatformAdmin(who.role) && (id === PLATFORM_OPERATOR_ORG_ID || !!(await activeGrant(pool, id, who.userId)));
      if (!member && !operatorAccess) throw new ForbiddenException({ error: 'org_not_in_memberships' });
    }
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
    const profile = await pool.query(
      `SELECT id, org_id, legal_form, status, registration_number, registering_authority, country_code,
              sector, stage, contact_name, contact_email, contact_phone, pep_flag, beneficial_owner_declared,
              created_at, updated_at
       FROM innovator_profile WHERE org_id = $1 AND deleted_at IS NULL`,
      [id],
    );
    return { ...org.rows[0], members: members.rows, innovator_profile: profile.rows[0] ?? null };
  }

  /** Service-to-service: does the organisation hold an ACTIVE innovator profile? sandbox-lifecycle-service gates SUBMITTED on it (G-056). */
  @Get('innovator-profiles/:orgId/active')
  async innovatorProfileActive(@Param('orgId') orgId: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
    const { rowCount } = await getPool().query(`SELECT 1 FROM innovator_profile WHERE org_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL LIMIT 1`, [orgId]);
    return { active: (rowCount ?? 0) > 0 };
  }

  /** Reporting (G-056): counts of active innovator profiles by legal form. Operator and supervisor read scope only. */
  @Get('innovator-profiles/summary')
  async innovatorProfileSummary(
    @Headers('authorization') auth?: string,
    @Headers('x-user-id') hUser?: string,
    @Headers('x-member-role') hRole?: string,
  ) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    if (!requirePlatformAdmin(who.role) && who.role !== 'REGULATOR') {
      throw new ForbiddenException({ error: 'role_not_permitted', detail: 'PLATFORM_ADMIN or REGULATOR role required' });
    }
    const { rows } = await pool.query(
      `SELECT td.code AS legal_form, td.label, COUNT(p.id)::int AS total,
              COUNT(p.id) FILTER (WHERE p.status = 'ACTIVE')::int AS active
       FROM type_definition td
       LEFT JOIN innovator_profile p ON p.legal_form = td.code AND p.deleted_at IS NULL
       WHERE td.domain = 'innovator_legal_form' AND td.active = true
       GROUP BY td.code, td.label, td.sort_order ORDER BY td.sort_order`,
    );
    return { by_legal_form: rows, total: rows.reduce((n: number, r: { total: number }) => n + r.total, 0) };
  }

  /** Structured legal-form profile for an INNOVATOR organisation (G-056). */
  @Get('orgs/:orgId/innovator-profile')
  async getInnovatorProfile(
    @Param('orgId') orgId: string,
    @Headers('authorization') auth?: string,
    @Headers('x-user-id') hUser?: string,
    @Headers('x-member-role') hRole?: string,
  ) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    if (!requirePlatformAdmin(who.role)) {
      const member = await memberRoleIn(pool, orgId, who.userId);
      if (!member) throw new ForbiddenException({ error: 'org_not_in_memberships' });
    }
    const { rows } = await pool.query(
      `SELECT id, org_id, legal_form, status, registration_number, registering_authority, country_code,
              sector, stage, contact_name, contact_email, contact_phone, pep_flag, beneficial_owner_declared,
              created_at, updated_at
       FROM innovator_profile WHERE org_id = $1 AND deleted_at IS NULL`,
      [orgId],
    );
    if (rows.length === 0) throw new NotFoundException({ error: 'innovator_profile_not_found' });
    return rows[0];
  }

  @Put('orgs/:orgId/innovator-profile')
  async putInnovatorProfile(
    @Param('orgId') orgId: string,
    @Body() body: {
      legal_form?: string;
      registration_number?: string | null;
      registering_authority?: string | null;
      country_code?: string | null;
      sector?: string | null;
      stage?: string | null;
      contact_name?: string | null;
      contact_email?: string | null;
      contact_phone?: string | null;
      pep_flag?: boolean;
      beneficial_owner_declared?: boolean;
    },
    @Headers('authorization') auth?: string,
    @Headers('x-user-id') hUser?: string,
    @Headers('x-member-role') hRole?: string,
    @Headers('x-org-id') headerOrg?: string,
  ) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const isAdmin = requirePlatformAdmin(who.role);
    if (!isAdmin) {
      if (who.verified) {
        const role = await memberRoleIn(pool, orgId, who.userId);
        if (role !== 'OWNER') throw new ForbiddenException({ error: 'role_not_permitted', detail: 'OWNER member role required' });
      } else {
        const scoped = await orgScope(pool, who, headerOrg || orgId, true);
        if (scoped !== orgId) throw new ForbiddenException({ error: 'org_not_in_memberships' });
      }
    }
    const org = await pool.query(`SELECT org_id, org_type FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [orgId]);
    if (org.rowCount === 0) throw new NotFoundException({ error: 'org_not_found' });
    if (org.rows[0].org_type !== 'INNOVATOR') {
      throw new BadRequestException({ error: 'innovator_profile_only_for_innovator_org' });
    }
    if (!body?.legal_form?.trim()) throw new BadRequestException({ error: 'legal_form_required' });
    const legalForm = body.legal_form.trim();
    const validForm = await pool.query(
      `SELECT 1 FROM type_definition WHERE domain = 'innovator_legal_form' AND code = $1 AND active = true`,
      [legalForm],
    );
    if (validForm.rowCount === 0) throw new BadRequestException({ error: 'invalid_legal_form', code: legalForm });
    if (legalForm === 'REGISTERED_COMPANY' && !body.registration_number?.trim()) {
      throw new BadRequestException({ error: 'registration_number_required_for_registered_company' });
    }
    const country = body.country_code?.trim() ? body.country_code.trim().toUpperCase() : null;
    if (country && !/^[A-Z]{2}$/.test(country)) {
      throw new BadRequestException({ error: 'invalid_country_code' });
    }
    const status = 'ACTIVE';
    const existing = await pool.query(
      `SELECT id, status FROM innovator_profile WHERE org_id = $1 AND deleted_at IS NULL`,
      [orgId],
    );
    const fields = [
      legalForm,
      body.registration_number?.trim() || null,
      body.registering_authority?.trim() || null,
      country,
      body.sector?.trim() || null,
      body.stage?.trim() || null,
      body.contact_name?.trim() || null,
      body.contact_email?.trim() || null,
      body.contact_phone?.trim() || null,
      body.pep_flag === true,
      body.beneficial_owner_declared === true,
    ];
    let profileId: string;
    let oldStatus: string | null = null;
    if ((existing.rowCount ?? 0) > 0) {
      profileId = existing.rows[0].id;
      oldStatus = existing.rows[0].status;
      await pool.query(
        `UPDATE innovator_profile SET
           legal_form = $2, status = $3, registration_number = $4, registering_authority = $5,
           country_code = $6, sector = $7, stage = $8, contact_name = $9, contact_email = $10,
           contact_phone = $11, pep_flag = $12, beneficial_owner_declared = $13, updated_at = now()
         WHERE id = $1 AND org_id = $14 AND deleted_at IS NULL`,
        [profileId, ...fields.slice(0, 1), status, ...fields.slice(1), orgId],
      );
    } else {
      profileId = randomUUID();
      await pool.query(
        `INSERT INTO innovator_profile (
           id, org_id, legal_form, status, registration_number, registering_authority, country_code,
           sector, stage, contact_name, contact_email, contact_phone, pep_flag, beneficial_owner_declared
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [profileId, orgId, ...fields.slice(0, 1), status, ...fields.slice(1)],
      );
    }
    if (oldStatus !== status) {
      await pool.query(
        `INSERT INTO innovator_profile_status_log (status_log_id, org_id, profile_id, old_status, new_status, reason, changed_by_user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [randomUUID(), orgId, profileId, oldStatus, status, oldStatus ? 'updated' : 'created', who.userId],
      );
    }
    const { rows } = await pool.query(
      `SELECT id, org_id, legal_form, status, registration_number, registering_authority, country_code,
              sector, stage, contact_name, contact_email, contact_phone, pep_flag, beneficial_owner_declared,
              created_at, updated_at
       FROM innovator_profile WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [profileId, orgId],
    );
    return rows[0];
  }

  @Post('orgs')
  async createOrg(@Body() body: { name: string; slug: string; org_type: string }, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    if (!requirePlatformAdmin(who.role)) throw new ForbiddenException({ error: 'forbidden', detail: 'PLATFORM_ADMIN role required' });
    await requireStepUp(pool, who);
    if (!body?.name?.trim() || !body?.slug?.trim()) throw new BadRequestException({ error: 'name_and_slug_required' });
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

  /** The caller's own profile, memberships and MFA state. Reachable while MFA is pending so a user can see what to do next. */
  @Get('me')
  async me(@Headers('authorization') auth?: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole, { allowMfaPending: true });
    const { rows } = await pool.query(
      `SELECT om.org_id, om.member_role, o.name AS org_name, o.org_type
       FROM organization_members om JOIN organizations o ON o.org_id = om.org_id
       WHERE om.user_id = $1 AND om.deleted_at IS NULL`,
      [who.userId],
    );
    const active = rows.find((m: { org_id: string }) => m.org_id === orgId)?.org_id ?? rows[0]?.org_id ?? null;
    const factor = await pool.query(`SELECT 1 FROM user_mfa_factors WHERE user_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL`, [who.userId]);
    return {
      org_id: active,
      user_id: who.userId,
      role: who.role,
      memberships: rows,
      mfa_required_roles: MFA_REQUIRED_ROLES,
      mfa: { required: mfaRequiredForRole(who.role), enrolled: (factor.rowCount ?? 0) > 0, verified_at: who.mfaVerifiedAt },
    };
  }

  /** T138 — offboarding export: a JSON dump of the org's own data this service
   *  owns (org record, members, API keys metadata — never key secrets). Formal
   *  closure is a separate step: transition the org to SUSPENDED/CLOSED via its
   *  existing status log, same as any other status change (never a hard delete). */
  /** The operator asks for access to one tenant's records, with a reason. Nothing opens until the tenant approves. */
  @Post('break-glass')
  async requestBreakGlass(@Body() body: { org_id: string; reason: string }, @Headers('authorization') auth?: string, @Headers('x-member-role') hRole?: string, @Headers('x-user-id') hUser?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    if (!requirePlatformAdmin(who.role)) {
      throw new ForbiddenException({ error: 'forbidden', detail: 'PLATFORM_ADMIN role required' });
    }
    await requireStepUp(pool, who);
    const userId = who.userId;
    if (!body.org_id || !body.reason || !body.reason.trim()) {
      return { error: 'org_id_and_reason_required' };
    }
    const org = await pool.query(`SELECT 1 FROM organizations WHERE org_id = $1 AND deleted_at IS NULL`, [body.org_id]);
    if (org.rowCount === 0) {
      return { error: 'org_not_found' };
    }
    const id = randomUUID();
    await pool.query(`INSERT INTO access_grants (id, org_id, grant_type_code, grantee_user_id, mandate_ref, status, requested_by_user_id) VALUES ($1, $2, 'BREAK_GLASS', $3, $4, 'REQUESTED', $3)`, [id, body.org_id, userId, body.reason]);
    await logGrant(pool, body.org_id, id, null, 'REQUESTED', body.reason, userId);
    return { id, org_id: body.org_id, status: 'REQUESTED' };
  }

  /** Owners and admins of an organisation see the grants against it. A platform admin sees the grants they requested. */
  @Get('break-glass')
  async listBreakGlass(@Headers('x-org-id') orgId?: string, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const role = who.verified ? await memberRoleIn(pool, org, who.userId) : null;
    const manages = !who.verified || (role !== null && ['OWNER', 'ADMIN'].includes(role));
    if (!manages && !requirePlatformAdmin(who.role)) throw new ForbiddenException({ error: 'role_not_permitted' });
    const { rows } = await pool.query(
      `SELECT id, org_id, requested_by_user_id, mandate_ref AS reason, status, decided_by_user_id, decided_at, expires_at, created_at
       FROM access_grants
       WHERE org_id = $1 AND grant_type_code = 'BREAK_GLASS' AND deleted_at IS NULL AND ($2::boolean OR requested_by_user_id = $3)
       ORDER BY created_at DESC LIMIT 100`,
      [org, manages, who.userId],
    );
    return { grants: rows };
  }

  /** The tenant's own account holder decides. The requester never decides their own request. */
  @Post('break-glass/:id/:decision')
  async decideBreakGlass(@Param('id') id: string, @Param('decision') decision: string, @Body() body: { reason?: string }, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser);
    await requireStepUp(pool, who);
    if (!['approve', 'deny', 'revoke'].includes(decision)) {
      return { error: 'unknown_decision' };
    }
    const cur = await pool.query(`SELECT org_id, requested_by_user_id, status FROM access_grants WHERE id = $1 AND grant_type_code = 'BREAK_GLASS' AND deleted_at IS NULL`, [id]);
    if (cur.rowCount === 0) {
      return { error: 'grant_not_found' };
    }
    const g = cur.rows[0];
    const expected = decision === 'revoke' ? 'APPROVED' : 'REQUESTED';
    if (g.status !== expected) {
      return { error: 'invalid_state', expected, current: g.status };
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
      `UPDATE access_grants SET status = $2, decided_by_user_id = $3, decided_at = now(), expires_at = COALESCE($4, expires_at), updated_at = now() WHERE id = $1 AND org_id = $5`,
      [id, next, userId, expiresAt, g.org_id],
    );
    return { id, status: next, expires_at: expiresAt };
  }

  @Get('break-glass-check')
  async checkBreakGlass(@Query('org_id') orgId?: string, @Query('user_id') userId?: string, @Headers() headers: Record<string, string | string[] | undefined> = {}) {
    // Service-to-service lookup: it reveals whether a named operator holds access to a tenant.
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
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
    const who = await requireCaller(pool, auth, headerUserId, memberRole);
    if (!requirePlatformAdmin(who.role)) {
      throw new ForbiddenException({ error: 'forbidden', detail: 'PLATFORM_ADMIN role required' });
    }
    await requireStepUp(pool, who);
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

  /** Starts TOTP enrolment for the signed-in user. Reachable while MFA is pending, since enrolment is how a privileged
   *  user gets out of that state. The secret is shown once and stored encrypted. */
  @Post('mfa/enroll')
  async mfaEnroll(@Headers('authorization') auth?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, undefined, undefined, { allowMfaPending: true });
    if (!who.verified) throw new ForbiddenException({ error: 'session_required' });
    const key = mfaKey();
    const active = await pool.query(`SELECT 1 FROM user_mfa_factors WHERE user_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL`, [who.userId]);
    if ((active.rowCount ?? 0) > 0) throw new ConflictException({ error: 'already_enrolled' });
    const org = (await pool.query(`SELECT org_id FROM organization_members WHERE user_id = $1 AND deleted_at IS NULL ORDER BY org_id LIMIT 1`, [who.userId])).rows[0]?.org_id ?? PLATFORM_OPERATOR_ORG_ID;
    const user = (await pool.query(`SELECT email FROM users WHERE id = $1`, [who.userId])).rows[0];
    const stale = await pool.query(`SELECT id FROM user_mfa_factors WHERE user_id = $1 AND status = 'PENDING' AND deleted_at IS NULL`, [who.userId]);
    for (const old of stale.rows) {
      await pool.query(`UPDATE user_mfa_factors SET status = 'REVOKED', updated_at = now() WHERE id = $1`, [old.id]);
      await pool.query(`INSERT INTO user_mfa_factor_status_log (status_log_id, org_id, factor_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, 'PENDING', 'REVOKED', 'superseded by a new enrolment', $4)`, [randomUUID(), org, old.id, who.userId]);
    }
    const secret = generateTotpSecret();
    const id = randomUUID();
    await pool.query(`INSERT INTO user_mfa_factors (id, org_id, user_id, factor_type, secret_ciphertext, status) VALUES ($1, $2, $3, 'TOTP', $4, 'PENDING')`, [id, org, who.userId, encryptSecret(secret, key)]);
    await pool.query(`INSERT INTO user_mfa_factor_status_log (status_log_id, org_id, factor_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'PENDING', 'enrolment started', $4)`, [randomUUID(), org, id, who.userId]);
    const label = encodeURIComponent(`Buffr Sandbox:${user?.email ?? who.userId}`);
    return { factor_id: id, secret, otpauth_uri: `otpauth://totp/${label}?secret=${secret}&issuer=Buffr%20Sandbox`, note: 'Add this to an authenticator app now. It is not shown again. Then call /mfa/verify with a code.' };
  }

  /** Checks a TOTP code. On success the factor becomes ACTIVE (first time) and this session records the verification time. */
  @Post('mfa/verify')
  async mfaVerify(@Body() body: { code?: string }, @Headers('authorization') auth?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, undefined, undefined, { allowMfaPending: true });
    if (!who.verified) throw new ForbiddenException({ error: 'session_required' });
    const key = mfaKey();
    const factor = (await pool.query(
      `SELECT id, org_id, secret_ciphertext, status, last_used_step, locked_until FROM user_mfa_factors
       WHERE user_id = $1 AND status IN ('ACTIVE', 'PENDING') AND deleted_at IS NULL
       ORDER BY (status = 'ACTIVE') DESC, created_at DESC LIMIT 1`,
      [who.userId],
    )).rows[0];
    if (!factor) throw new ConflictException({ error: 'mfa_not_enrolled' });
    if (factor.locked_until && new Date(factor.locked_until) > new Date()) {
      throw new HttpException({ error: 'mfa_locked', locked_until: factor.locked_until }, HttpStatus.TOO_MANY_REQUESTS);
    }
    const step = verifyTotp(decryptSecret(factor.secret_ciphertext, key), String(body?.code ?? ''), Date.now(), factor.last_used_step === null ? null : Number(factor.last_used_step));
    if (step === null) {
      const maxFailed = await mfaPolicyValue(pool, 'MAX_FAILED_ATTEMPTS', 5);
      const lockoutMinutes = await mfaPolicyValue(pool, 'LOCKOUT_MINUTES', 15);
      await pool.query(
        `UPDATE user_mfa_factors
         SET failed_attempts = CASE WHEN failed_attempts + 1 >= $2 THEN 0 ELSE failed_attempts + 1 END,
             locked_until = CASE WHEN failed_attempts + 1 >= $2 THEN now() + make_interval(mins => $3::int) ELSE locked_until END,
             updated_at = now()
         WHERE id = $1`,
        [factor.id, maxFailed, lockoutMinutes],
      );
      throw new UnauthorizedException({ error: 'invalid_code' });
    }
    await pool.query(`UPDATE user_mfa_factors SET last_used_step = $2, failed_attempts = 0, locked_until = NULL, status = 'ACTIVE', updated_at = now() WHERE id = $1`, [factor.id, step]);
    if (factor.status === 'PENDING') {
      await pool.query(`INSERT INTO user_mfa_factor_status_log (status_log_id, org_id, factor_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, 'PENDING', 'ACTIVE', 'first code verified', $4)`, [randomUUID(), factor.org_id, factor.id, who.userId]);
    }
    const verifiedAt = new Date();
    await pool.query(`UPDATE sessions SET mfa_verified_at = $2 WHERE token_hash = $1 AND revoked_at IS NULL`, [sha256(auth!.slice('Bearer '.length)), verifiedAt]);
    return { mfa_verified_at: verifiedAt.toISOString(), factor_status: 'ACTIVE' };
  }

  /** Self-registration creates an innovator account. Any other role needs a platform admin who has verified MFA. */
  @Post('users')
  async createUser(
    @Body() body: { email: string; display_name: string; password: string; role?: string },
    @Headers('authorization') auth?: string,
    @Headers('x-user-id') hUser?: string,
    @Headers('x-member-role') hRole?: string,
    @Headers('x-forwarded-for') forwardedFor?: string,
  ) {
    const pool = getPool();
    // Every attempt counts against the source address the console proxy forwards, so a flood of registrations is refused with 429.
    const source = String(forwardedFor ?? 'unknown').split(',')[0]!.trim() || 'unknown';
    const gate = registrationThrottle.check(source);
    if (gate.blocked) throw new HttpException({ error: 'too_many_attempts', retry_after_seconds: gate.retryAfterSeconds }, HttpStatus.TOO_MANY_REQUESTS);
    registrationThrottle.recordFailure(source);
    const email = String(body?.email ?? '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !String(body?.display_name ?? '').trim()) {
      throw new BadRequestException({ error: 'invalid_input', detail: 'a valid email and a display name are required' });
    }
    if (typeof body.password !== 'string' || body.password.length < MIN_PASSWORD_LENGTH) {
      throw new BadRequestException({ error: 'password_too_short', min: MIN_PASSWORD_LENGTH });
    }
    let role = 'INNOVATOR_USER';
    if (body.role && body.role !== role) {
      const who = await requireCaller(pool, auth, hUser, hRole);
      if (!requirePlatformAdmin(who.role)) throw new ForbiddenException({ error: 'role_requires_platform_admin' });
      await requireStepUp(pool, who);
      const valid = await pool.query(`SELECT 1 FROM type_definition WHERE domain = 'user_role' AND code = $1 AND active = true`, [body.role]);
      if (valid.rowCount === 0) throw new BadRequestException({ error: 'invalid_role', code: body.role });
      role = body.role;
    }
    const existing = await pool.query(`SELECT 1 FROM users WHERE email = $1 AND deleted_at IS NULL`, [email]);
    if (existing.rowCount && existing.rowCount > 0) {
      throw new ConflictException({ error: 'email_already_registered' });
    }
    const id = randomUUID();
    await pool.query(
      `INSERT INTO users (id, email, display_name, role, password_hash)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, email, body.display_name.trim(), role, await hashPassword(body.password)],
    );
    return { id, email, display_name: body.display_name.trim(), role };
  }

  @Post('sessions')
  async login(@Body() body: { email: string; password: string }) {
    const pool = getPool();
    const account = String(body?.email ?? '').trim().toLowerCase();
    const gate = loginThrottle.check(account);
    if (gate.blocked) throw new HttpException({ error: 'too_many_attempts', retry_after_seconds: gate.retryAfterSeconds }, HttpStatus.TOO_MANY_REQUESTS);
    const user = await pool.query(
      `SELECT id, password_hash, role FROM users WHERE email = $1 AND deleted_at IS NULL`,
      [account],
    );
    const row = user.rows[0];
    const typed = String(body?.password ?? '');
    const check = await verifyPassword(typed, row?.password_hash || (await TIMING_DUMMY_HASH));
    if (!row || !row.password_hash || !check.ok) {
      loginThrottle.recordFailure(account);
      throw new UnauthorizedException({ error: 'invalid_credentials' });
    }
    loginThrottle.recordSuccess(account);
    // PW-1: a hash from the earlier scheme, or a weaker one, is rewritten as Argon2id now that the password is proven. A failed rewrite never blocks sign-in.
    if (check.rehash) {
      try {
        await pool.query(`UPDATE users SET password_hash = $1, updated_at = now() WHERE id = $2`, [await hashPassword(typed), row.id]);
      } catch (e) {
        logger.warn('password rehash failed', { user_id: row.id, error: e instanceof Error ? e.message : String(e) });
      }
    }
    const token = randomBytes(32).toString('base64url');
    const sessionId = randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
    await pool.query(
      `INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [sessionId, row.id, sha256(token), expiresAt],
    );
    const factor = await pool.query(`SELECT 1 FROM user_mfa_factors WHERE user_id = $1 AND status = 'ACTIVE' AND deleted_at IS NULL`, [row.id]);
    // A privileged role holds a pending session: it works only for /mfa/enroll, /mfa/verify and /me until MFA is verified.
    return {
      token,
      user_id: row.id,
      role: row.role,
      expires_at: expiresAt.toISOString(),
      mfa_required: mfaRequiredForRole(row.role),
      mfa_enrolled: (factor.rowCount ?? 0) > 0,
    };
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
      `SELECT s.user_id, u.email, u.display_name, u.role, s.mfa_verified_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.deleted_at IS NULL`,
      [sha256(token)],
    );
    if (rows.length === 0) {
      return { error: 'invalid_or_expired_session' };
    }
    // A privileged role without a verified MFA session is not authenticated for anything but the MFA routes.
    if (mfaRequiredForRole(rows[0].role) && !rows[0].mfa_verified_at) {
      return { error: 'mfa_required' };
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
      mfa_verified_at: rows[0].mfa_verified_at ? new Date(rows[0].mfa_verified_at).toISOString() : null,
      memberships: memberships.rows,
    };
  }

  /** A2/A8 — M2M credential issuance. The raw token is returned exactly once.
   *  A key expires by default (policy row) and may be scoped to one workspace and its datasets. */
  @Post('api-keys')
  async createApiKey(
    @Body() body: { label: string; expires_at?: string; workspace_id?: string; dataset_codes?: string[] },
    @Headers('x-org-id') orgId?: string,
    @Headers('authorization') auth?: string,
    @Headers('x-user-id') hUser?: string,
    @Headers('x-member-role') hRole?: string,
  ) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const userId = who.userId;
    const org = await orgScope(pool, who, orgId, true);
    if (!body?.label) {
      return { error: 'label_required' };
    }
    const expiry = resolveExpiry(new Date(), body.expires_at, await loadKeyPolicy(pool));
    if ('error' in expiry) {
      return { error: expiry.error };
    }
    if (body.workspace_id) {
      const found = await workspaceExistsInOrg(org, body.workspace_id);
      if (found === null) throw new ServiceUnavailableException({ error: 'workspace_service_unavailable' });
      if (!found) {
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
  async rotateApiKey(@Param('id') id: string, @Headers('x-org-id') headerOrg?: string, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const userId = who.userId;
    const orgId = await orgScope(pool, who, headerOrg, true);
    const cur = await pool.query(
      `SELECT id, org_id, label, status, expires_at, workspace_id FROM api_keys WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
      [id, orgId],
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
    await pool.query(`UPDATE api_keys SET status = 'ROTATED', expires_at = $2 WHERE id = $1 AND org_id = $3`, [id, graceEnd, old.org_id]);
    return { id: newId, rotated_from: id, key_prefix: prefix, token, expires_at: next.expiresAt, old_key_valid_until: graceEnd, note: 'Store this now — it is not shown again' };
  }

  @Get('api-keys')
  async listApiKeys(@Headers('x-org-id') headerOrg?: string, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const orgId = await orgScope(pool, who, headerOrg, false);
    const { rows } = await pool.query(
      `SELECT id, label, key_prefix, status, last_used_at, expires_at, created_at, workspace_id, rotated_from_key_id,
              CASE WHEN status IN ('ACTIVE', 'ROTATED') AND expires_at IS NOT NULL AND expires_at <= now() THEN 'EXPIRED' ELSE status END AS effective_status
       FROM api_keys WHERE org_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`,
      [orgId],
    );
    return { api_keys: rows };
  }

  @Post('api-keys/:id/revoke')
  async revokeApiKey(@Param('id') id: string, @Headers('x-org-id') headerOrg?: string, @Headers('authorization') auth?: string, @Headers('x-user-id') hUser?: string, @Headers('x-member-role') hRole?: string) {
    const pool = getPool();
    const who = await requireCaller(pool, auth, hUser, hRole);
    const userId = who.userId;
    const orgId = await orgScope(pool, who, headerOrg, true);
    const current = await pool.query(`SELECT org_id, status FROM api_keys WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`, [id, orgId]);
    if (current.rowCount === 0) {
      return { error: 'api_key_not_found' };
    }
    // A rotated key stays valid through its grace period, so a leaked one must be revocable before the grace ends.
    if (!['ACTIVE', 'ROTATED'].includes(current.rows[0].status)) {
      return { error: 'invalid_state', expected: 'ACTIVE or ROTATED', current: current.rows[0].status };
    }
    await pool.query(
      `INSERT INTO api_key_status_log (status_log_id, org_id, api_key_id, old_status, new_status, reason, changed_by_user_id)
       VALUES ($1, $2, $3, $4, 'REVOKED', 'revoked', $5)`,
      [randomUUID(), current.rows[0].org_id, id, current.rows[0].status, userId || null],
    );
    await pool.query(`UPDATE api_keys SET status = 'REVOKED', revoked_at = now() WHERE id = $1 AND org_id = $2`, [id, orgId]);
    return { id, status: 'REVOKED' };
  }

  /** Service-to-service (workspace-service): issues the API key a workspace container uses to call the gateway. The key is
   *  scoped to that workspace and expires by the key policy. Issued at provision, revoked when the workspace is destroyed. */
  @Post('internal/workspace-keys')
  async issueWorkspaceKey(
    @Body() body: { org_id?: string; workspace_id?: string; user_id?: string },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
    if (!body?.org_id || !body.workspace_id) throw new BadRequestException({ error: 'org_id_and_workspace_id_required' });
    const pool = getPool();
    const found = await workspaceExistsInOrg(body.org_id, body.workspace_id);
    if (found === null) throw new ServiceUnavailableException({ error: 'workspace_service_unavailable' });
    if (!found) throw new NotFoundException({ error: 'workspace_not_found_in_org' });
    const expiry = resolveExpiry(new Date(), undefined, await loadKeyPolicy(pool));
    if ('error' in expiry) throw new BadRequestException({ error: expiry.error });
    const { token, prefix, hash } = generateApiKey();
    const id = randomUUID();
    const userId = body.user_id && /^[0-9a-f-]{36}$/i.test(body.user_id) ? body.user_id : undefined;
    await this.insertKey(pool, { id, org: body.org_id, label: `workspace ${body.workspace_id.slice(0, 8)}`, hash, prefix, userId, expiresAt: expiry.expiresAt, workspaceId: body.workspace_id, datasets: [], reason: 'issued for workspace compute' });
    return { id, key_prefix: prefix, token, expires_at: expiry.expiresAt, workspace_id: body.workspace_id };
  }

  /** Service-to-service (workspace-service): extends the expiry of a live workspace key that is inside the renewal window (or lapsed),
   *  keeping the same secret so the running containers need no restart. A revoked or rotated key is never renewed. */
  @Post('internal/workspace-keys/renew')
  async renewWorkspaceKeys(
    @Body() body: { org_id?: string; workspace_id?: string },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
    if (!body?.org_id || !body.workspace_id) throw new BadRequestException({ error: 'org_id_and_workspace_id_required' });
    const pool = getPool();
    const policy = await loadKeyPolicy(pool);
    const now = new Date();
    const { rows } = await pool.query(
      `SELECT k.id, k.expires_at FROM api_keys k
       WHERE k.org_id = $1 AND k.workspace_id = $2 AND k.status = 'ACTIVE' AND k.deleted_at IS NULL
         AND EXISTS (SELECT 1 FROM organizations o WHERE o.org_id = k.org_id AND o.status = 'ACTIVE' AND o.deleted_at IS NULL)`,
      [body.org_id, body.workspace_id],
    );
    let renewed = 0;
    let expiresAt: Date | null = null;
    for (const k of rows) {
      const due = renewalDue(now, k.expires_at ? new Date(k.expires_at) : null, policy);
      if (!due.due) continue;
      await pool.query(
        `INSERT INTO api_key_status_log (status_log_id, org_id, api_key_id, old_status, new_status, reason) VALUES ($1, $2, $3, 'ACTIVE', 'ACTIVE', $4)`,
        [randomUUID(), body.org_id, k.id, `renewed to ${due.expiresAt.toISOString()}`],
      );
      await pool.query(`UPDATE api_keys SET expires_at = $3 WHERE id = $1 AND org_id = $2`, [k.id, body.org_id, due.expiresAt]);
      renewed += 1;
      expiresAt = due.expiresAt;
    }
    return { workspace_id: body.workspace_id, renewed, expires_at: expiresAt };
  }

  /** Service-to-service (workspace-service): revokes every live key of one workspace when the workspace is destroyed. */
  @Post('internal/workspace-keys/revoke')
  async revokeWorkspaceKeys(
    @Body() body: { org_id?: string; workspace_id?: string },
    @Headers() headers: Record<string, string | string[] | undefined> = {},
  ) {
    if (!isServiceCall(headers)) throw new UnauthorizedException({ error: 'service_token_required' });
    if (!body?.org_id || !body.workspace_id) throw new BadRequestException({ error: 'org_id_and_workspace_id_required' });
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, status FROM api_keys WHERE org_id = $1 AND workspace_id = $2 AND status IN ('ACTIVE', 'ROTATED') AND deleted_at IS NULL`,
      [body.org_id, body.workspace_id],
    );
    for (const k of rows) {
      await pool.query(
        `INSERT INTO api_key_status_log (status_log_id, org_id, api_key_id, old_status, new_status, reason) VALUES ($1, $2, $3, $4, 'REVOKED', 'workspace destroyed')`,
        [randomUUID(), body.org_id, k.id, k.status],
      );
      await pool.query(`UPDATE api_keys SET status = 'REVOKED', revoked_at = now() WHERE id = $1 AND org_id = $2`, [k.id, body.org_id]);
    }
    return { workspace_id: body.workspace_id, revoked: rows.length };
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
         AND (expires_at IS NULL OR expires_at > now())
         AND EXISTS (SELECT 1 FROM organizations o WHERE o.org_id = api_keys.org_id AND o.status = 'ACTIVE' AND o.deleted_at IS NULL)`,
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
    await pool.query(`UPDATE api_keys SET last_used_at = now() WHERE id = $1 AND org_id = $2`, [rows[0].id, rows[0].org_id]);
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

const logger = createLogger('identity-service');

async function bootstrap() {
  enforceBootGuard('identity-service', ['MFA_ENCRYPTION_KEY']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.useGlobalFilters(new DatabaseErrorFilter()); // a malformed id is a 400, an unreachable upstream a 503, never an unhandled 500
  hardenService(app, 'identity-service');
  app.enableCors(corsOptions());
  const port = Number(process.env.PORT) || 3001;
  await app.listen(port, '0.0.0.0');
  logger.info('listening', { port: port });
}
bootstrap();
