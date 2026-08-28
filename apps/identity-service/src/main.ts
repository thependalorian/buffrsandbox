import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID, randomBytes, scryptSync, createHash } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

// Roles requiring MFA are a static policy rule, not data — not a type_definition row.
const MFA_REQUIRED_ROLES = ['PLATFORM_ADMIN', 'BANK_OPS', 'REGULATOR'];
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
      [id, body.email, body.display_name, body.role || 'FINTECH_USER', hashPassword(body.password)],
    );
    return { id, email: body.email, display_name: body.display_name, role: body.role || 'FINTECH_USER' };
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
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3001, '0.0.0.0');
  console.log('identity-service listening on 3001');
}
bootstrap();
