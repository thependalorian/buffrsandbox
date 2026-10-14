import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * M3-4 (DEC-19, D-10): synthetic_customers becomes synthetic_parties (party_type_code). The service reads
 * and writes the target; the API shape (catalog slug, PII attestation) is unchanged.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'synthetic-data-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}', UPSTREAM_BANK: 'http://127.0.0.1:1' },
);
const fx = new Fixtures(pool, stack);
const SD = 'synthetic-data-service';
let org: string; let user: TestUser;

const party = (type: string, name: string, ref: string) => pool.query(
  `INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name) VALUES ($1, $2, $3, 'FNB', $4, $5)`,
  [randomUUID(), org, type, ref, name]);
const asUser = () => ({ token: user.token, headers: { 'x-org-id': org } });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('parties');
  user = await fx.user('parties', 'INNOVATOR_USER', org);
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`DELETE FROM synthetic_parties WHERE org_id = $1`, [org]);
  await pool.query(`DELETE FROM pii_attestations WHERE org_id = $1`, [org]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('synthetic parties', () => {
  it('every synthetic customer is a PERSON party with the same id and attributes', async () => {
    const missing = await pool.query(
      `SELECT count(*)::int AS n FROM synthetic_customers c WHERE NOT EXISTS (
         SELECT 1 FROM synthetic_parties p WHERE p.id = c.id AND p.party_type_code = 'PERSON' AND p.org_id = c.org_id
           AND p.institution_code = c.institution_code AND p.external_ref = c.external_ref AND p.display_name = c.display_name)`);
    expect(missing.rows[0].n).toBe(0);
    const old = (await pool.query(`SELECT count(*)::int AS n FROM synthetic_customers`)).rows[0].n;
    const view = (await pool.query(`SELECT count(*)::int AS n FROM synthetic_customers_compat`)).rows[0].n;
    expect(view).toBeGreaterThanOrEqual(old);
  });

  it('the catalog keeps its dataset slug and counts persons only', async () => {
    await party('PERSON', 'Test Person One', `p1-${fx.runId}`);
    await party('PERSON', 'Test Person Two', `p2-${fx.runId}`);
    await party('BUSINESS', 'Test Business', `b1-${fx.runId}`);
    const r = await stack.call(SD, 'GET', '/catalog', asUser());
    const slug = r.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers');
    expect(slug.rows).toBe(2);
  });

  it('the no-real-PII attestation scans every party type in the target table', async () => {
    const clean = await stack.call(SD, 'POST', '/pii-attestation/run', asUser());
    expect(clean.status).toBe(201);
    expect(clean.json.passed).toBe(true);
    expect(clean.json.records_scanned).toBeGreaterThanOrEqual(3);
    await party('BUSINESS', 'leak@example.invalid', `b2-${fx.runId}`);
    const dirty = await stack.call(SD, 'POST', '/pii-attestation/run', asUser());
    expect(dirty.json.passed).toBe(false);
    expect(dirty.json.findings).toEqual([expect.objectContaining({ source: 'synthetic_parties', field: 'display_name', pattern: 'email_address' })]);
  });

  it('another organisation sees none of these parties, and a call without a session is refused', async () => {
    const other = await fx.org('parties-other');
    const u = await fx.user('parties-other', 'INNOVATOR_USER', other);
    await fx.login(u);
    const r = await stack.call(SD, 'GET', '/catalog', { token: u.token, headers: { 'x-org-id': other } });
    expect(r.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers').rows).toBe(0);
    expect((await stack.call(SD, 'GET', '/catalog', {})).status).toBe(401);
  });
});
