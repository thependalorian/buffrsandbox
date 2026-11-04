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

  it('the certificate runs for the configured validity, not a fixed 365 days', async () => {
    const years = Number((await pool.query(`SELECT metadata->>'value' AS v FROM type_definition WHERE domain = 'cran_accreditation_policy' AND code = 'CERTIFICATE_VALIDITY_YEARS'`)).rows[0].v);
    const { rows } = await pool.query(`SELECT issued_at, expires_at FROM csp_accreditations WHERE id = $1`, [id]);
    const spanDays = (new Date(rows[0].expires_at).getTime() - new Date(rows[0].issued_at).getTime()) / 86_400_000;
    expect(spanDays).toBeGreaterThan(years * 365);
    expect(spanDays).toBeLessThan(years * 366 + 2);
  });

  it('revocation is refused for an applicant and for a regulator that is not CRAN', async () => {
    const body = { reason: 'breach of conditions', notice_reference: 'NOTICE-1' };
    expect((await stack.call(PKI, 'POST', `/accreditations/${id}/revoke`, { ...as(applicant, applicantOrg), body })).status).toBe(403);
    expect((await stack.call(PKI, 'POST', `/accreditations/${id}/revoke`, { ...as(other, otherOrg), body })).status).toBe(403);
    expect((await pool.query(`SELECT status FROM csp_accreditations WHERE id = $1`, [id])).rows[0].status).toBe('ACCREDITED');
  });

  it('the CRAN officer revokes with a reason and a notice reference, and the log records it', async () => {
    const ok = await stack.call(PKI, 'POST', `/accreditations/${id}/revoke`, { ...as(officer, cranOrg), body: { reason: 'breach of conditions', notice_reference: 'NOTICE-1' } });
    expect(ok.status).toBe(201);
    expect(ok.json.status).toBe('REVOKED');
    expect((await pool.query(`SELECT count(*)::int AS n FROM csp_accreditation_status_log WHERE accreditation_id = $1 AND new_status = 'REVOKED'`, [id])).rows[0].n).toBe(1);
  });
});

describe('the CRAN accreditation process', () => {
  it('describes the stages, documents, paths and numbers CRAN published, from configuration', async () => {
    const p = (await stack.call(PKI, 'GET', '/accreditation-process', as(applicant, applicantOrg))).json;
    expect(p.stages.map((s: { code: string }) => s.code)).toEqual(['CLASSIFY', 'APPLY', 'EVALUATE', 'DECIDE', 'ACCREDITED']);
    expect(p.documents.map((d: { code: string }) => d.code)).toEqual(expect.arrayContaining(['CERTIFICATE_POLICY', 'CERTIFICATION_PRACTICE_STATEMENT', 'BUSINESS_CONTINUITY_PLAN']));
    expect(p.paths.map((x: { code: string }) => x.code)).toEqual(['NAMIBIA_ACCREDITATION', 'FOREIGN_RECOGNITION']);
    expect(p.policy).toMatchObject({ DECISION_TARGET_BUSINESS_DAYS: 90, DECISION_PERIOD_DAYS: 90, DECISION_EXTENSION_MAX_DAYS: 60, CERTIFICATE_VALIDITY_YEARS: 4, CONDITION_BREACH_MAX_FINE_NAD: 500000, EXISTING_PROVIDER_REGULARISATION_MONTHS: 12, OFFENCE_MAX_FINE_NAD: 50000 });
  });

  it('classifies a service with the three-question test', async () => {
    const yes = { supplies_service: true, performs_certification_function: true, claims_recognised_status: true };
    const call = (body: object) => stack.call(PKI, 'POST', '/accreditation-process/classify', { ...as(applicant, applicantOrg), body });
    expect((await call({ ...yes, applicant_origin: 'FOREIGN' })).json).toMatchObject({ result: 'APPLICATION_REQUIRED', path: 'FOREIGN_RECOGNITION' });
    expect((await call({ ...yes, performs_certification_function: false, applicant_origin: 'NAMIBIA_BASED' })).json).toMatchObject({ result: 'NOT_A_CERTIFICATION_SERVICE', holding_out_warning: true });
    expect((await call({ unsure: true })).json.result).toBe('WRITE_TO_CRAN');
  });

  it('gives a pending application the regulation decision period and the briefing target', async () => {
    const made = await stack.call(PKI, 'POST', '/accreditations', { ...as(applicant, applicantOrg), body: { applicant_name: 'Target Co', accreditation_class: 'SERVICE', product_or_service_name: 'Sign', purpose: 'test' } });
    const got = (await stack.call(PKI, 'GET', `/accreditations/${made.json.id}`, as(applicant, applicantOrg))).json;
    expect(got.decision_target).toMatchObject({ days: 90, business_days: 90, applies: true });
    const span = (iso: string) => Math.round((new Date(iso).getTime() - new Date(got.created_at).getTime()) / 86_400_000);
    expect(span(got.decision_target.due_by)).toBe(90);
    expect(span(got.decision_target.latest_if_extended)).toBe(150);
    expect(span(got.decision_target.business_days_due_by)).toBeGreaterThan(125);
  });

  it('publishes the register without a session and without internal identifiers', async () => {
    const res = await stack.call(PKI, 'GET', '/accreditations', {});
    expect(res.status).toBe(200);
    expect(res.json.accreditations.length).toBeGreaterThan(0);
    expect(res.json.accreditations.every((a: Record<string, unknown>) => !('org_id' in a))).toBe(true);
    expect((await stack.call(PKI, 'GET', `/accreditations/${randomBytes(1).length}`, {})).status).toBe(401);
  });
});
