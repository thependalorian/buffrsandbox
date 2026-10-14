import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** Accreditation decisions (ETA 2019 s.41-46) are taken only by a named user in a CRAN supervisor org. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'pki-service' }],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  },
);
const fx = new Fixtures(pool, stack);
const PKI = 'pki-service';
let applicant: TestUser; let officer: TestUser; let other: TestUser;
let applicantOrg: string; let cranOrg: string; let otherOrg: string;

beforeAll(async () => {
  await stack.start();
  applicantOrg = await fx.org('applicant');
  cranOrg = await fx.org('cran');
  otherOrg = await fx.org('other');
  await pool.query(`UPDATE organizations SET org_type = 'REGULATOR', metadata = jsonb_build_object('regulator_code', 'CRAN') WHERE org_id = $1`, [cranOrg]);
  await pool.query(`UPDATE organizations SET org_type = 'REGULATOR', metadata = jsonb_build_object('regulator_code', 'BON') WHERE org_id = $1`, [otherOrg]);
  applicant = await fx.user('applicant', 'INNOVATOR_USER', applicantOrg);
  officer = await fx.user('officer', 'REGULATOR', cranOrg);
  other = await fx.user('other', 'REGULATOR', otherOrg);
  for (const u of [applicant, officer, other]) await fx.login(u);
  await fx.enrolAndVerify(officer);
  await fx.enrolAndVerify(other);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const as = (u: TestUser, org: string) => ({ token: u.token, headers: { 'x-org-id': org } });

describe('accreditation decisions', () => {
  let id: string;

  it('an applicant can apply but cannot accredit their own application', async () => {
    const r = await stack.call(PKI, 'POST', '/accreditations', { ...as(applicant, applicantOrg), body: { applicant_name: 'Acme', accreditation_class: 'SERVICE', product_or_service_name: 'Sign', purpose: 'test' } });
    expect(r.status).toBe(201);
    id = r.json.id;
    const denied = await stack.call(PKI, 'POST', `/accreditations/${id}/accredit`, as(applicant, applicantOrg));
    expect(denied.status).toBe(403);
  });

  it('a regulator that is not CRAN is refused', async () => {
    const denied = await stack.call(PKI, 'POST', `/accreditations/${id}/accredit`, as(other, otherOrg));
    expect(denied.status).toBe(403);
    expect((await pool.query(`SELECT status FROM csp_accreditations WHERE id = $1`, [id])).rows[0].status).toBe('PENDING');
  });

  it('the CRAN officer accredits and the status log records it', async () => {
    const ok = await stack.call(PKI, 'POST', `/accreditations/${id}/accredit`, as(officer, cranOrg));
    expect(ok.status).toBe(201);
    expect(ok.json.status).toBe('ACCREDITED');
    expect((await pool.query(`SELECT count(*)::int AS n FROM csp_accreditation_status_log WHERE accreditation_id = $1`, [id])).rows[0].n).toBe(2);
  });
});
