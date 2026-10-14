import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * M3-1 (DEC-19): open banking consents and data-share consents are one table, consent_records.
 * Runs the real consent-manager-service (session auth), the real open-banking-service (OAuth flow; header
 * trust on for it only, because the OAuth endpoints are called by third parties with no platform session),
 * regulatory-status-service and audit-service. Every status change must be audited before it happens.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(
  ROOT,
  [
    { name: 'identity-service' },
    { name: 'consent-manager-service' },
    { name: 'regulatory-status-service' },
    { name: 'audit-service' },
    { name: 'open-banking-service', headerTrust: true },
  ],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_REGULATORY_STATUS: 'http://127.0.0.1:{regulatory-status-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  },
);
const fx = new Fixtures(pool, stack);
const CM = 'consent-manager-service';
const OB = 'open-banking-service';
let alice: TestUser; let bob: TestUser; let aliceOrg: string; let bobOrg: string;

beforeAll(async () => {
  await stack.start();
  aliceOrg = await fx.org('alice');
  bobOrg = await fx.org('bob');
  alice = await fx.user('alice', 'INNOVATOR_USER', aliceOrg);
  bob = await fx.user('bob', 'INNOVATOR_USER', bobOrg);
  await fx.login(alice);
  await fx.login(bob);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const asOrg = (u: TestUser, org: string) => ({ token: u.token, headers: { 'x-org-id': org } });
const logOf = async (id: string) =>
  (await pool.query(`SELECT old_status, new_status FROM consent_status_log WHERE consent_id = $1 ORDER BY changed_at, status_log_id`, [id])).rows;

describe('data-share consent through consent-manager-service', () => {
  let id: string;

  it('a request writes one DATA_SHARE row to consent_records and a log row', async () => {
    const r = await stack.call(CM, 'POST', '/consents', { ...asOrg(alice, aliceOrg), body: { subject_ref: `subj-${fx.runId}`, grantee_org_id: bobOrg, scope_code: 'TAX_CERTIFICATE', purpose: 'test' } });
    expect(r.status).toBe(201);
    id = r.json.id;
    const row = (await pool.query(`SELECT consent_type_code, status, org_id FROM consent_records WHERE id = $1`, [id])).rows[0];
    expect(row).toEqual({ consent_type_code: 'DATA_SHARE', status: 'REQUESTED', org_id: aliceOrg });
    expect(await logOf(id)).toEqual([{ old_status: null, new_status: 'REQUESTED' }]);
    expect((await pool.query(`SELECT count(*)::int AS n FROM consent_requests WHERE id = $1`, [id])).rows[0].n).toBe(0);
  });

  it('grant, share and revoke work and log every transition', async () => {
    expect((await stack.call(CM, 'POST', `/consents/${id}/grant`, { ...asOrg(alice, aliceOrg) })).json.status).toBe('GRANTED');
    const share = await stack.call(CM, 'POST', `/consents/${id}/share`, { ...asOrg(alice, aliceOrg), body: { shared_resource_type: 'TAX_CERTIFICATE', shared_resource_ref: 'ref-1' } });
    expect(share.status).toBe(201);
    expect(share.json.consent_request_id).toBe(id);
    const shares = await stack.call(CM, 'GET', `/consents/${id}/shares`, asOrg(alice, aliceOrg));
    expect(shares.json.shares).toHaveLength(1);
    expect((await stack.call(CM, 'POST', `/consents/${id}/revoke`, { ...asOrg(alice, aliceOrg), body: { reason: 'test' } })).json.status).toBe('REVOKED');
    expect((await logOf(id)).map((l) => l.new_status)).toEqual(['REQUESTED', 'GRANTED', 'REVOKED']);
    const audited = await pool.query(`SELECT payload->>'new_status' AS s FROM audit_events WHERE resource_id = $1 AND event_type = 'CONSENT_STATUS_CHANGE' ORDER BY created_at`, [id]);
    expect(audited.rows.map((r) => r.s)).toEqual(['GRANTED', 'REVOKED']);
  });

  it('a change that cannot be audited does not happen', async () => {
    const dead = new Stack(ROOT, [{ name: 'consent-manager-service' }], {
      SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
      UPSTREAM_IDENTITY: `http://127.0.0.1:${stack.port('identity-service')}`,
      UPSTREAM_AUDIT: 'http://127.0.0.1:1',
    });
    await dead.start();
    try {
      const made = await dead.call(CM, 'POST', '/consents', { ...asOrg(alice, aliceOrg), body: { subject_ref: `subj-${fx.runId}-b`, grantee_org_id: bobOrg, scope_code: 'TAX_CERTIFICATE', purpose: 'test' } });
      expect(made.status).toBe(201);
      const refused = await dead.call(CM, 'POST', `/consents/${made.json.id}/grant`, { ...asOrg(alice, aliceOrg) });
      expect(refused.status).toBe(503);
      expect(refused.json.error).toBe('audit_unavailable');
      expect((await pool.query(`SELECT status FROM consent_records WHERE id = $1`, [made.json.id])).rows[0].status).toBe('REQUESTED');
    } finally {
      dead.stop();
    }
  }, 120_000);

  it('the old compatibility view returns the row in the old shape', async () => {
    const r = await pool.query(`SELECT scope_code, purpose, status, grantee_org_id FROM consent_requests_compat WHERE id = $1`, [id]);
    expect(r.rows[0]).toEqual({ scope_code: 'TAX_CERTIFICATE', purpose: 'test', status: 'REVOKED', grantee_org_id: bobOrg });
  });

  it('another organisation cannot read or change the consent', async () => {
    expect((await stack.call(CM, 'GET', `/consents/${id}`, asOrg(bob, bobOrg))).json.error).toBe('consent_not_found');
    expect((await stack.call(CM, 'POST', `/consents/${id}/grant`, asOrg(bob, bobOrg))).json.error).toBe('consent_not_found');
    expect((await stack.call(CM, 'GET', '/consents', asOrg(bob, bobOrg))).json.consents).toHaveLength(0);
    expect((await stack.call(CM, 'GET', `/consents/${id}`, {})).status).toBe(401);
  });

  it('an open banking consent is not visible as a data-share consent', async () => {
    const obId = randomUUID();
    await pool.query(`INSERT INTO consent_records (id, org_id, consent_type_code, status, institution_code) VALUES ($1, $2, 'OPEN_BANKING', 'AWAITING_AUTHORIZATION', 'TEST')`, [obId, aliceOrg]);
    expect((await stack.call(CM, 'GET', `/consents/${obId}`, asOrg(alice, aliceOrg))).json.error).toBe('consent_not_found');
    expect((await stack.call(CM, 'GET', '/consents', asOrg(alice, aliceOrg))).json.consents.some((c: { id: string }) => c.id === obId)).toBe(false);
    await pool.query(`UPDATE consent_records SET deleted_at = now() WHERE id = $1`, [obId]);
  });
});

describe('open banking consent through open-banking-service', () => {
  it('par, authorize, consent authorization, token and introspection run on consent_records', async () => {
    const verifier = randomBytes(32).toString('base64url');
    const challenge = createHash('sha256').update(verifier).digest('base64url');
    const redirect = 'http://localhost:3000/callback';
    const par = await stack.call(OB, 'POST', '/par', { headers: { 'x-org-id': aliceOrg }, body: { client_id: 'sandbox_client_demo', redirect_uri: redirect, code_challenge: challenge, state: 's1' } });
    expect(par.json.request_uri).toMatch(/^urn:buffrsandbox:par:/);
    const auth = await stack.call(OB, 'GET', `/authorize?request_uri=${encodeURIComponent(par.json.request_uri)}&institution_code=BW`, { headers: { 'x-org-id': aliceOrg } });
    expect(auth.json.error).toBeUndefined();
    const id = auth.json.consent_id as string;
    const row = (await pool.query(`SELECT consent_type_code, status FROM consent_records WHERE id = $1`, [id])).rows[0];
    expect(row).toEqual({ consent_type_code: 'OPEN_BANKING', status: 'AWAITING_AUTHORIZATION' });
    const ok = await stack.call(OB, 'POST', `/consents/${id}/authorize`, { headers: { 'x-org-id': aliceOrg }, body: {} });
    expect(ok.json.status).toBe('AUTHORIZED');
    expect((await logOf(id)).map((l) => l.new_status)).toEqual(['AUTHORIZED']);
    const tok = await stack.call(OB, 'POST', '/token', { headers: { 'x-org-id': aliceOrg }, body: { grant_type: 'authorization_code', code: ok.json.code, code_verifier: verifier, redirect_uri: redirect } });
    expect(tok.json.consent_id).toBe(id);
    const intro = await stack.call(OB, 'GET', '/introspect', { headers: { authorization: `Bearer ${tok.json.access_token}`, 'x-org-id': aliceOrg } });
    expect(intro.json.active).toBe(true);
    expect(intro.json.consent_id).toBe(id);
    const compat = await pool.query(`SELECT status, institution_code FROM open_banking_consents_compat WHERE id = $1`, [id]);
    expect(compat.rows[0]).toEqual({ status: 'AUTHORIZED', institution_code: 'BW' });
    expect((await pool.query(`SELECT count(*)::int AS n FROM open_banking_consents WHERE id = $1`, [id])).rows[0].n).toBe(0);
    await pool.query(`UPDATE consent_records SET deleted_at = now() WHERE id = $1`, [id]);
  });
});

describe('migration 0108 backfill', () => {
  it('copies rows of both old tables with the same ids and logs, and is idempotent', async () => {
    const sql = readFileSync(join(ROOT, 'packages/db/src/migrations/0108_consent_records_compatibility.sql'), 'utf8');
    const start = sql.indexOf('-- backfill');
    const end = sql.indexOf('-- data shares, tokens and codes');
    const backfill = sql.slice(start, end).replace(/ALTER TABLE consent_status_log DROP CONSTRAINT[^;]*;\s*ALTER TABLE consent_status_log RENAME COLUMN[^;]*;/, '').replace(/ALTER TABLE consent_status_log ADD CONSTRAINT[^;]*;/, '');
    const dataShare = randomUUID(); const ob = randomUUID(); const obLog = randomUUID();
    const c = await pool.connect();
    try {
      await c.query('BEGIN');
      await c.query(`INSERT INTO consent_requests (id, org_id, subject_ref, grantee_org_id, scope_code, purpose, status) VALUES ($1, $2, 's', $3, 'TAX_CERTIFICATE', 'p', 'REQUESTED')`, [dataShare, aliceOrg, bobOrg]);
      await c.query(`INSERT INTO open_banking_consents (id, org_id, oauth_client_id, institution_code, scopes, status) VALUES ($1, $2, $3, 'X', '["accounts"]'::jsonb, 'AUTHORIZED')`, [ob, aliceOrg, (await c.query(`SELECT id FROM oauth_clients LIMIT 1`)).rows[0].id]);
      await c.query(`INSERT INTO open_banking_consent_status_log (status_log_id, org_id, consent_id, old_status, new_status) VALUES ($1, $2, $3, NULL, 'AUTHORIZED')`, [obLog, aliceOrg, ob]);
      for (let pass = 0; pass < 2; pass++) await c.query(backfill);
      const recs = await c.query(`SELECT id, consent_type_code FROM consent_records WHERE id = ANY($1::varchar[]) ORDER BY consent_type_code`, [[dataShare, ob]]);
      expect(recs.rows.map((r) => r.consent_type_code)).toEqual(['DATA_SHARE', 'OPEN_BANKING']);
      expect((await c.query(`SELECT count(*)::int AS n FROM consent_status_log WHERE status_log_id = $1`, [obLog])).rows[0].n).toBe(1);
    } finally {
      await c.query('ROLLBACK');
      c.release();
    }
  }, 60_000);
});
