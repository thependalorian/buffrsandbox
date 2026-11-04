import { corsOptions, enforceBootGuard, DatabaseErrorFilter, isServiceCall } from '@buffrsandbox/auth';
import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { Controller, Get, Post, Body, Param, Headers, Module } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { getPool, PLATFORM_OPERATOR_ORG_ID, hardenService } from '@buffrsandbox/db';
import { createTenantMiddleware, requirePlatformAdmin } from '@buffrsandbox/auth';
import { createLogger, createTraceMiddleware } from '@buffrsandbox/telemetry';
import { contextOf, decryptWith, dueForRotation, encryptWith, newDataKey, parseMaster, signWith, unwrapKey, verifyWith, versionOf, wrapKey } from './keyring';

/**
 * Key management. Owns managed_key, managed_key_status_log, managed_key_use_log (0085).
 * Data keys are wrapped by a master held outside the database. Keys whose purpose has
 * custody AUDIT use a different master, so an instance holding only the operator master
 * cannot touch audit keys, and the reverse. Key material never leaves in clear.
 */
const SERVICE_NAME = 'key-management-service';
const PORT = Number(process.env.PORT) || 3050;

type Purpose = { custody: string; rotationDays: number };
type Pool = ReturnType<typeof getPool>;

async function purposeOf(pool: Pool, code: string): Promise<Purpose | null> {
  const { rows } = await pool.query(`SELECT metadata FROM type_definition WHERE domain = 'key_purpose' AND code = $1 AND active = true`, [code]);
  if (!rows.length) return null;
  return { custody: String(rows[0].metadata?.custody || 'OPERATOR'), rotationDays: Number(rows[0].metadata?.rotation_days) || 90 };
}

/** The master for a custody. Absent or malformed means the custody is unavailable on this instance. */
function masterFor(custody: string): Buffer | null {
  const m = parseMaster(custody === 'AUDIT' ? process.env.KMS_AUDIT_MASTER_KEY : process.env.KMS_MASTER_KEY);
  const other = parseMaster(custody === 'AUDIT' ? process.env.KMS_MASTER_KEY : process.env.KMS_AUDIT_MASTER_KEY);
  // Separate custody: the two masters must differ.
  return m && !(other && other.equals(m)) ? m : null;
}

async function logUse(pool: Pool, orgId: string, keyId: string, operation: string, outcome: string, userId?: string) {
  await pool.query(
    `INSERT INTO managed_key_use_log (id, org_id, key_id, operation, outcome, performed_by_user_id) VALUES ($1, $2, $3, $4, $5, $6)`,
    [randomUUID(), orgId, keyId, operation, outcome, userId || null],
  );
}

async function createVersion(pool: Pool, orgId: string, purposeCode: string, purpose: Purpose, master: Buffer, version: number, userId?: string, reason = 'created') {
  const id = randomUUID();
  await pool.query(
    `INSERT INTO managed_key (id, org_id, purpose_code, key_version, wrapped_key, status) VALUES ($1, $2, $3, $4, $5, 'ACTIVE')`,
    [id, orgId, purposeCode, version, wrapKey(master, newDataKey(), id)],
  );
  await pool.query(
    `INSERT INTO managed_key_status_log (status_log_id, org_id, key_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, NULL, 'ACTIVE', $4, $5)`,
    [randomUUID(), orgId, id, reason, userId || null],
  );
  return id;
}

@Controller()
class AppController {
  @Get('health')
  health() {
    return {
      status: 'ok',
      service: SERVICE_NAME,
      port: PORT,
      custody_available: { OPERATOR: !!masterFor('OPERATOR'), AUDIT: !!masterFor('AUDIT') },
    };
  }

  /** Creates the first key for a purpose in the caller's tenant. */
  @Post('keys')
  async create(@Body() body: { purpose_code: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers('x-member-role') role?: string) {
    if (!requirePlatformAdmin(role)) return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = body?.purpose_code ? await purposeOf(pool, body.purpose_code) : null;
    if (!purpose) return { error: 'unknown_purpose' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const existing = await pool.query(`SELECT 1 FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND deleted_at IS NULL`, [org, body.purpose_code]);
    if (existing.rowCount) return { error: 'key_exists_rotate_instead' };
    const id = await createVersion(pool, org, body.purpose_code, purpose, master, 1, userId);
    return { id, purpose_code: body.purpose_code, version: 1, status: 'ACTIVE' };
  }

  /** A platform service asks for the first key of a purpose to exist (idempotent). Only a service token qualifies; people use POST /keys. */
  @Post('keys/ensure')
  async ensure(@Body() body: { purpose_code: string }, @Headers() headers: Record<string, string | string[] | undefined> = {}, @Headers('x-org-id') orgId?: string) {
    if (!isServiceCall(headers)) return { error: 'service_call_required' };
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = body?.purpose_code ? await purposeOf(pool, body.purpose_code) : null;
    if (!purpose) return { error: 'unknown_purpose' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const existing = await pool.query(`SELECT id, key_version FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY key_version DESC LIMIT 1`, [org, body.purpose_code]);
    if (existing.rowCount) return { id: existing.rows[0].id, purpose_code: body.purpose_code, version: existing.rows[0].key_version, status: 'ACTIVE', created: false };
    const id = await createVersion(pool, org, body.purpose_code, purpose, master, 1, undefined, 'created on first use by a service');
    return { id, purpose_code: body.purpose_code, version: 1, status: 'ACTIVE', created: true };
  }

  /** Issues the next version. The old version keeps decrypting and stops encrypting. */
  @Post('keys/:purpose/rotate')
  async rotate(@Param('purpose') purposeCode: string, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string, @Headers('x-member-role') role?: string) {
    if (!requirePlatformAdmin(role)) return { error: 'forbidden', detail: 'PLATFORM_ADMIN role required' };
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = await purposeOf(pool, purposeCode);
    if (!purpose) return { error: 'unknown_purpose' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const cur = await pool.query(
      `SELECT id, key_version FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY key_version DESC LIMIT 1`,
      [org, purposeCode],
    );
    if (!cur.rowCount) return { error: 'no_active_key' };
    const next = cur.rows[0].key_version + 1;
    const id = await createVersion(pool, org, purposeCode, purpose, master, next, userId, `rotated from version ${cur.rows[0].key_version}`);
    await pool.query(
      `INSERT INTO managed_key_status_log (status_log_id, org_id, key_id, old_status, new_status, reason, changed_by_user_id) VALUES ($1, $2, $3, 'ACTIVE', 'ROTATED', $4, $5)`,
      [randomUUID(), org, cur.rows[0].id, `replaced by version ${next}`, userId || null],
    );
    await pool.query(`UPDATE managed_key SET status = 'ROTATED', updated_at = now() WHERE id = $1 AND org_id = $2`, [cur.rows[0].id, org]);
    return { id, purpose_code: purposeCode, version: next, status: 'ACTIVE' };
  }

  /** Metadata only. Wrapped or clear key material is never returned. */
  @Get('keys')
  async list(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, purpose_code, key_version, status, created_at FROM managed_key WHERE org_id = $1 AND deleted_at IS NULL ORDER BY purpose_code, key_version DESC`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    return { keys: rows };
  }

  /** Active keys older than their purpose's rotation period. */
  @Get('keys-due')
  async due(@Headers('x-org-id') orgId?: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT k.id, k.purpose_code, k.key_version, k.created_at, (t.metadata->>'rotation_days')::int AS rotation_days
       FROM managed_key k JOIN type_definition t ON t.domain = 'key_purpose' AND t.code = k.purpose_code
       WHERE k.org_id = $1 AND k.status = 'ACTIVE' AND k.deleted_at IS NULL`,
      [orgId || PLATFORM_OPERATOR_ORG_ID],
    );
    const now = new Date();
    return { due: rows.filter((r) => dueForRotation(new Date(r.created_at), r.rotation_days || 90, now)) };
  }

  @Post('encrypt')
  async encrypt(@Body() body: { purpose_code: string; plaintext_b64: string; context?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = body?.purpose_code ? await purposeOf(pool, body.purpose_code) : null;
    if (!purpose) return { error: 'unknown_purpose' };
    if (typeof body.plaintext_b64 !== 'string') return { error: 'plaintext_b64_required' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const k = await pool.query(
      `SELECT id, key_version, wrapped_key FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY key_version DESC LIMIT 1`,
      [org, body.purpose_code],
    );
    if (!k.rowCount) return { error: 'no_active_key' };
    const row = k.rows[0];
    const token = encryptWith(unwrapKey(master, row.wrapped_key, row.id), Buffer.from(body.plaintext_b64, 'base64'), row.key_version, contextOf(org, body.purpose_code, row.key_version, body.context));
    await logUse(pool, org, row.id, 'ENCRYPT', 'OK', userId);
    return { ciphertext: token, key_version: row.key_version };
  }

  @Post('decrypt')
  async decrypt(@Body() body: { purpose_code: string; ciphertext: string; context?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = body?.purpose_code ? await purposeOf(pool, body.purpose_code) : null;
    if (!purpose) return { error: 'unknown_purpose' };
    const version = typeof body.ciphertext === 'string' ? versionOf(body.ciphertext) : null;
    if (version === null) return { error: 'ciphertext_malformed' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const k = await pool.query(
      `SELECT id, wrapped_key, status FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND key_version = $3 AND deleted_at IS NULL`,
      [org, body.purpose_code, version],
    );
    if (!k.rowCount || k.rows[0].status === 'RETIRED') return { error: 'key_not_available' };
    const row = k.rows[0];
    try {
      const clear = decryptWith(unwrapKey(master, row.wrapped_key, row.id), body.ciphertext, contextOf(org, body.purpose_code, version, body.context));
      await logUse(pool, org, row.id, 'DECRYPT', 'OK', userId);
      return { plaintext_b64: clear.toString('base64'), key_version: version };
    } catch {
      await logUse(pool, org, row.id, 'DECRYPT', 'REFUSED', userId);
      return { error: 'decryption_failed' };
    }
  }

  /** Signs a message with the purpose's active key. The key never leaves this service. */
  @Post('sign')
  async sign(@Body() body: { purpose_code: string; message_b64: string; context?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = body?.purpose_code ? await purposeOf(pool, body.purpose_code) : null;
    if (!purpose) return { error: 'unknown_purpose' };
    if (typeof body.message_b64 !== 'string') return { error: 'message_b64_required' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const k = await pool.query(
      `SELECT id, key_version, wrapped_key FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND status = 'ACTIVE' AND deleted_at IS NULL ORDER BY key_version DESC LIMIT 1`,
      [org, body.purpose_code],
    );
    if (!k.rowCount) return { error: 'no_active_key' };
    const row = k.rows[0];
    const signature = signWith(unwrapKey(master, row.wrapped_key, row.id), Buffer.from(body.message_b64, 'base64'), row.key_version, contextOf(org, body.purpose_code, row.key_version, body.context));
    await logUse(pool, org, row.id, 'SIGN', 'OK', userId);
    return { signature, key_version: row.key_version };
  }

  /** Checks a signature against the key version it names, including a version that has since been rotated. */
  @Post('verify')
  async verify(@Body() body: { purpose_code: string; message_b64: string; signature: string; context?: string }, @Headers('x-org-id') orgId?: string, @Headers('x-user-id') userId?: string) {
    const pool = getPool();
    const org = orgId || PLATFORM_OPERATOR_ORG_ID;
    const purpose = body?.purpose_code ? await purposeOf(pool, body.purpose_code) : null;
    if (!purpose) return { error: 'unknown_purpose' };
    const version = typeof body.signature === 'string' ? versionOf(body.signature) : null;
    if (version === null || typeof body.message_b64 !== 'string') return { error: 'signature_malformed' };
    const master = masterFor(purpose.custody);
    if (!master) return { error: 'custody_master_unavailable', custody: purpose.custody };
    const k = await pool.query(
      `SELECT id, wrapped_key, status FROM managed_key WHERE org_id = $1 AND purpose_code = $2 AND key_version = $3 AND deleted_at IS NULL`,
      [org, body.purpose_code, version],
    );
    if (!k.rowCount || k.rows[0].status === 'RETIRED') return { error: 'key_not_available' };
    const row = k.rows[0];
    const valid = verifyWith(unwrapKey(master, row.wrapped_key, row.id), Buffer.from(body.message_b64, 'base64'), body.signature, contextOf(org, body.purpose_code, version, body.context));
    await logUse(pool, org, row.id, 'VERIFY', valid ? 'OK' : 'REFUSED', userId);
    return { valid, key_version: version };
  }
}

@Module({ controllers: [AppController] })
class AppModule {}

const logger = createLogger('key-management-service');

async function bootstrap() {
  enforceBootGuard('key-management-service', ['KMS_MASTER_KEY', 'KMS_AUDIT_MASTER_KEY']);
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  hardenService(app, 'key-management-service');
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware());
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(SERVICE_NAME));
  await app.listen(PORT, '0.0.0.0');
  logger.info('listening', { port: PORT });
}
bootstrap();
