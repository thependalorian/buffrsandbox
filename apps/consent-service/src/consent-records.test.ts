import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * M3-1 (DEC-19): open banking consents and data-share consents are one table, consent_records.
 * Runs the real consent-service (session auth), regulatory-status-service and audit-service. Every status change must be
 * audited before it happens. The open banking consent lifecycle (create, approve, revoke) is covered with the OAuth flow
 * in apps/oidc-service/src/oidc.test.ts.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(
  ROOT,
  [
    { name: 'identity-service' },
    { name: 'consent-service' },
    { name: 'regulatory-status-service' },
    { name: 'audit-service' },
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
const CM = 'consent-service';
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

describe('data-share consent through consent-service', () => {
  let id: string;

  it('a request writes one DATA_SHARE row to consent_records and a log row', async () => {
    const r = await stack.call(CM, 'POST', '/consents', { ...asOrg(alice, aliceOrg), body: { subject_ref: `subj-${fx.runId}`, grantee_org_id: bobOrg, scope_code: 'TAX_CERTIFICATE', purpose: 'test' } });
    expect(r.status).toBe(201);
    id = r.json.id;
    const row = (await pool.query(`SELECT consent_type_code, status, org_id FROM consent_records WHERE id = $1`, [id])).rows[0];
    expect(row).toEqual({ consent_type_code: 'DATA_SHARE', status: 'REQUESTED', org_id: aliceOrg });
    expect(await logOf(id)).toEqual([{ old_status: null, new_status: 'REQUESTED' }]);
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
    const dead = new Stack(ROOT, [{ name: 'consent-service' }], {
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

  it('the consent is one DATA_SHARE row in consent_records', async () => {
    const r = await pool.query(`SELECT scope_code, purpose, status, grantee_org_id FROM consent_records WHERE id = $1 AND consent_type_code = 'DATA_SHARE'`, [id]);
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
