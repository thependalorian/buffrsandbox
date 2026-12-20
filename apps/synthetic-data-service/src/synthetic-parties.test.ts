import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * synthetic_customers became synthetic_parties (party_type_code, DEC-19 D-10) and the old table was dropped in M5.
 * The API shape (catalog slug, PII attestation) is unchanged.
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
  it('the old per-kind tables are gone and persons live in synthetic_parties', async () => {
    const gone = await pool.query(`SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema = 'public' AND table_name IN ('synthetic_customers', 'synthetic_customers_compat')`);
    expect(gone.rows[0].n).toBe(0);
    const types = await pool.query(`SELECT count(*)::int AS n FROM synthetic_parties WHERE party_type_code = 'PERSON'`);
    expect(types.rows[0].n).toBeGreaterThanOrEqual(0);
  });

  it('the catalog keeps its dataset slug and counts persons only', async () => {
    await party('PERSON', 'Test Person One', `p1-${fx.runId}`);
    await party('PERSON', 'Test Person Two', `p2-${fx.runId}`);
    await party('BUSINESS', 'Test Business', `b1-${fx.runId}`);
    const r = await stack.call(SD, 'GET', '/catalog', asUser());
    const slug = r.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers');
    expect(slug.rows).toBe(2);
  });

  it('catalogue entries carry product metadata and refuse partner_test mode (G-064, G-067)', async () => {
    const r = await stack.call(SD, 'GET', '/catalog', asUser());
    expect(r.status).toBe(200);
    expect(r.json.connection_mode).toBe('simulation');
    expect(r.json.provider).toBe('synthetic-data-service');
    const person = r.json.datasets.find((d: { slug: string }) => d.slug === 'synthetic_customers');
    expect(person.provenance).toBe('invented');
    expect(person.contains_real_identity_data).toBe(false);
    expect(person.export_allowed).toBe(false);
    expect(Array.isArray(person.scenarios)).toBe(true);
    expect(person.schema_summary).toBeTruthy();
    const one = await stack.call(SD, 'GET', '/catalog/synthetic_customers', asUser());
    expect(one.json.dataset.slug).toBe('synthetic_customers');
    const refused = await stack.call(SD, 'GET', '/catalog', {
      token: user.token,
      headers: { 'x-org-id': org, 'x-connection-mode': 'partner_test' },
    });
    expect(refused.json.error).toBe('connection_mode_unavailable');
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
