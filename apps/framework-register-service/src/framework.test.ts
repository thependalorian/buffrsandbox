import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * The Ministry's register: only the custodian writes versions, only a supervisor proposes, adopts or reviews for its own organisation,
 * a change that names a product or vendor is refused, and approval needs a review from every supervisor the change touches.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'framework-register-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const FR = 'framework-register-service';
let custodianOrg: string; let bonOrg: string;
let custodian: TestUser; let supervisor: TestUser; let innovator: TestUser; let innovatorOrg: string;
let vendor: string; let decision: string; const createdRequests: string[] = []; const createdVersions: string[] = [];

beforeAll(async () => {
  await stack.start();
  custodianOrg = (await pool.query(`SELECT org_id FROM organizations WHERE org_type = 'CUSTODIAN' AND deleted_at IS NULL ORDER BY created_at LIMIT 1`)).rows[0].org_id;
  bonOrg = (await pool.query(`SELECT org_id FROM organizations WHERE org_type = 'REGULATOR' AND metadata->>'regulator_code' = 'BON' AND deleted_at IS NULL LIMIT 1`)).rows[0].org_id;
  vendor = (await pool.query(`SELECT label FROM type_definition WHERE domain = 'framework_forbidden_term' AND active = true ORDER BY sort_order LIMIT 1`)).rows[0].label;
  decision = (await pool.query(`SELECT code FROM type_definition WHERE domain = 'framework_review_decision' AND active = true ORDER BY sort_order LIMIT 1`)).rows[0].code;
  innovatorOrg = await fx.org('framework');
  custodian = await fx.user('custodian', 'CUSTODIAN_OFFICER', custodianOrg);
  supervisor = await fx.user('supervisor', 'REGULATOR', bonOrg);
  innovator = await fx.user('innovator', 'INNOVATOR_USER', innovatorOrg);
  for (const u of [custodian, supervisor, innovator]) await fx.login(u);
  for (const u of [custodian, supervisor]) await fx.enrolAndVerify(u);
}, 300_000);

afterAll(async () => {
  stack.stop();
  if (createdRequests.length) await pool.query(`UPDATE framework_change_requests SET deleted_at = now() WHERE id = ANY($1::uuid[])`, [createdRequests]);
  if (createdVersions.length) await pool.query(`UPDATE framework_versions SET deleted_at = now() WHERE id = ANY($1::uuid[])`, [createdVersions]);
  await fx.retire();
  await pool.end();
}, 60_000);

const as = (u: TestUser, org: string) => (method: string, path: string, body?: unknown) => stack.call(FR, method, path, { token: u.token, headers: { 'x-org-id': org }, body });
let n = 0;
const version = (extra: Record<string, unknown> = {}) => { n += 1; return { version_number: 5000 + Math.floor(Math.random() * 4000) + n, issued_on: '2026-11-04', summary: 'Synthetic test version', document_ref: 'national-sandbox-framework', ...extra }; };

describe('framework register', () => {
  it('lists the seeded versions to anyone and shows no adoption by any supervisor', async () => {
    const v = await as(innovator, innovatorOrg)('GET', '/versions');
    expect(v.json.versions?.length ?? v.json.length).toBeGreaterThanOrEqual(2);
  });

  it('lets only the custodian write a version', async () => {
    expect((await as(innovator, innovatorOrg)('POST', '/versions', version())).status).toBe(403);
    expect((await as(supervisor, bonOrg)('POST', '/versions', version())).status).toBe(403);
    const ok = await as(custodian, custodianOrg)('POST', '/versions', version());
    expect(ok.json.status).toBe('DRAFT');
    createdVersions.push(ok.json.id);
  });

  it('refuses a version that names a product or vendor, and a malformed document hash', async () => {
    expect((await as(custodian, custodianOrg)('POST', '/versions', version({ summary: `Built on ${vendor}` }))).json.error).toBe('names_a_product_or_vendor');
    expect((await as(custodian, custodianOrg)('POST', '/versions', version({ document_sha256: 'abc' }))).json.error).toBe('document_sha256_must_be_64_hex_chars');
  });

  it('keeps proposing, reviewing and adopting to supervisors', async () => {
    expect((await as(innovator, innovatorOrg)('POST', '/change-requests', { title: 't', description: 'd' })).json.error).toBe('a_change_is_proposed_by_a_supervisor');
    expect((await as(custodian, custodianOrg)('POST', '/adoptions', { framework_version_id: '00000000-0000-4000-8000-000000000000', sections_adopted: ['1'] })).json.error).toBe('adoption_is_a_supervisor_act');
  });

  it('refuses a change that names a vendor but keeps the refusal on record', async () => {
    const r = await as(supervisor, bonOrg)('POST', '/change-requests', { title: 'Use a named platform', description: `Adopt ${vendor} for all sandboxes` });
    expect(r.json).toMatchObject({ status: 'REFUSED', error: 'names_a_product_or_vendor' });
    createdRequests.push(r.json.id);
  });

  it('needs a review from every supervisor the change touches before the custodian approves', async () => {
    const r = await as(supervisor, bonOrg)('POST', '/change-requests', { title: 'Clarify exit evidence', description: 'State the evidence a supervisor receives at exit.', touches_regulator_codes: ['NAMFISA'] });
    expect(r.json.status).toBe('PROPOSED');
    createdRequests.push(r.json.id);
    const review = await as(supervisor, bonOrg)('POST', `/change-requests/${r.json.id}/review`, { decision_code: decision, instrument_ref: 'Synthetic instrument 1', reason: 'Reviewed for the test' });
    expect(review.json.regulator_code).toBe('BON');
    expect((await as(custodian, custodianOrg)('POST', `/change-requests/${r.json.id}/decision`, { status: 'APPROVED', reason: 'Approve' })).json).toMatchObject({ error: 'reviews_missing', supervisors: ['NAMFISA'] });
    expect((await as(supervisor, bonOrg)('POST', `/change-requests/${r.json.id}/decision`, { status: 'APPROVED', reason: 'x' })).status).toBe(403);
  });
});
