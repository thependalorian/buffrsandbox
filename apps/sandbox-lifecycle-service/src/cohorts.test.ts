import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * NAMFISA sandbox cohorts: the microlending and the crowdfunding and peer-to-peer lending cohorts have their own application
 * checklists, rubrics and parameters. A crowdfunding operator and a P2P platform in the crowdfunding and P2P cohort get different checklists again.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'sandbox-lifecycle-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const SL = 'sandbox-lifecycle-service';
let org: string; let applicant: TestUser; let operator: TestUser;
const made: string[] = [];
const as = (u: TestUser, o: string) => ({ token: u.token, headers: { 'x-org-id': o } });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('cohort');
  applicant = await fx.user('applicant', 'INNOVATOR_USER', org, 'OWNER');
  operator = await fx.user('operator', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID, 'OWNER');
  await fx.login(applicant);
  await fx.login(operator);
  await fx.enrolAndVerify(operator);
  // G-056: SUBMITTED requires an ACTIVE innovator_profile for the applicant org.
  await pool.query(
    `INSERT INTO innovator_profile (id, org_id, legal_form, status, country_code)
     VALUES ($1, $2, 'STARTUP', 'ACTIVE', 'NA')`,
    [randomUUID(), org],
  );
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE application_regulators SET deleted_at = now() WHERE application_id = ANY($1::uuid[])`, [made]);
  await pool.query(`UPDATE sandbox_applications SET deleted_at = now() WHERE id = ANY($1::uuid[])`, [made]);
  await pool.query(`UPDATE innovator_profile SET deleted_at = now() WHERE org_id = $1 AND deleted_at IS NULL`, [org]);
  await fx.retire();
  await pool.end();
}, 60_000);

async function newApp(body: object) {
  const r = await stack.call(SL, 'POST', '/applications', { ...as(applicant, org), body: { title: `cohort-test ${fx.runId}`, ...body } });
  if (r.json?.id) made.push(r.json.id);
  return r;
}
const assignNamfisa = (id: string) => stack.call(SL, 'POST', `/applications/${id}/regulators`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body: { regulator_code: 'NAMFISA' } });
const checklist = async (id: string) => (await stack.call(SL, 'GET', `/applications/${id}/requirements`, as(applicant, org))).json.requirements.map((r: { code: string }) => r.code) as string[];

describe('cohort checklists', () => {
  it('gives a crowdfunding operator the crowdfunding and P2P checklist with the platform rules, and none of the microlending items', async () => {
    const created = await newApp({ cohort_code: 'CF_P2P', category_code: 'CROWDFUNDING_PLATFORM_OPERATOR' });
    expect(created.status, JSON.stringify(created.json)).toBe(201);
    expect(created.json).toMatchObject({ cohort_code: 'CF_P2P', category_code: 'CROWDFUNDING_PLATFORM_OPERATOR' });
    await assignNamfisa(created.json.id);
    const codes = await checklist(created.json.id);
    expect(codes).toEqual(expect.arrayContaining(['CFP2P_APPLICATION_FORM', 'CFP2P_FEE_PROOF', 'CFP2P_EXIT_STRATEGY', 'CFP2P_KEY_PERSON_CONDUCT', 'CFP2P_PLATFORM_RULES', 'CFP2P_STANDARD_OFFER_DOCUMENT']));
    expect(codes).not.toContain('CFP2P_P2P_LOAN_TERMS');
    expect(codes.some((c) => !c.startsWith('CFP2P_'))).toBe(false);
    expect((await pool.query(`SELECT cohort_code FROM sandbox_applications WHERE id = $1`, [created.json.id])).rows[0].cohort_code).toBe('CF_P2P');
  });

  it('gives a P2P lending platform the loan terms item instead of the platform rules', async () => {
    const created = await newApp({ cohort_code: 'CF_P2P', category_code: 'P2P_LENDING_PLATFORM' });
    await assignNamfisa(created.json.id);
    const codes = await checklist(created.json.id);
    expect(codes).toContain('CFP2P_P2P_LOAN_TERMS');
    expect(codes).not.toContain('CFP2P_PLATFORM_RULES');
    expect(codes).not.toContain('CFP2P_STANDARD_OFFER_DOCUMENT');
  });

  it('keeps an application that names no cohort in Cohort 1 once NAMFISA is assigned, with the original checklist', async () => {
    const created = await newApp({});
    expect(created.json.cohort_code).toBeNull();
    await assignNamfisa(created.json.id);
    expect((await pool.query(`SELECT cohort_code FROM sandbox_applications WHERE id = $1`, [created.json.id])).rows[0].cohort_code).toBe('MICROLENDING');
    const codes = await checklist(created.json.id);
    expect(codes).toContain('BP_FINANCIAL_PROJECTIONS');
    expect(codes.some((c) => c.startsWith('CFP2P_'))).toBe(false);
  });

  it('refuses an unknown cohort, and a category from another cohort', async () => {
    expect((await newApp({ cohort_code: 'NOPE' })).json.error).toBe('invalid_cohort_code');
    expect((await newApp({ cohort_code: 'CF_P2P', category_code: 'MICROLENDER' })).json.error).toBe('invalid_category_code_for_cohort');
    expect((await newApp({ category_code: 'P2P_LENDING_PLATFORM' })).json.error).toBe('cohort_code_required_with_category_code');
  });

  it('blocks submission of a crowdfunding application until every required crowdfunding and P2P item has evidence', async () => {
    const created = await newApp({ cohort_code: 'CF_P2P', category_code: 'P2P_LENDING_PLATFORM' });
    await assignNamfisa(created.json.id);
    const submit = await stack.call(SL, 'POST', `/applications/${created.json.id}/transition`, { ...as(applicant, org), body: { status: 'SUBMITTED' } });
    expect(submit.json.error).toBe('application_requirements_incomplete');
    const missing = submit.json.missing.map((m: { code: string }) => m.code);
    expect(missing).toContain('CFP2P_P2P_LOAN_TERMS');
    expect(missing).not.toContain('CFP2P_PLATFORM_RULES');
    expect(missing.every((c: string) => c.startsWith('CFP2P_'))).toBe(true);
  });
});

describe('cohort rubric and parameters', () => {
  it('scores a crowdfunding application on the six pillars, and a microlending application on the original criteria', async () => {
    const c2 = await newApp({ cohort_code: 'CF_P2P', category_code: 'CROWDFUNDING_PLATFORM_OPERATOR' });
    const pillars = ['p1_innovation', 'p2_readiness', 'p3_consumer_protection', 'p4_governance', 'p5_financial_soundness', 'p6_regulatory_insight'];
    const good = await stack.call(SL, 'POST', `/applications/${c2.json.id}/eligibility-check?regulator_code=NAMFISA`, { ...as(applicant, org), body: { scores: Object.fromEntries(pillars.map((p) => [p, 80])) } });
    expect(good.status, JSON.stringify(good.json)).toBe(201);
    expect(good.json.rubric_name).toMatch(/crowdfunding and P2P, six pillars/);
    expect(good.json.passed).toBe(true);
    const old = await stack.call(SL, 'POST', `/applications/${c2.json.id}/eligibility-check?regulator_code=NAMFISA`, { ...as(applicant, org), body: { scores: { req_duration: 80 } } });
    expect(old.json.error).toBe('unknown_rubric_dimensions');
    const c1 = await newApp({ cohort_code: 'MICROLENDING' });
    const wrong = await stack.call(SL, 'POST', `/applications/${c1.json.id}/eligibility-check?regulator_code=NAMFISA`, { ...as(applicant, org), body: { scores: { p1_innovation: 80 } } });
    expect(wrong.json.error).toBe('unknown_rubric_dimensions');
  });

  it('carries the crowdfunding and P2P parameters as configuration with their sources', async () => {
    const rows = (await pool.query(`SELECT param_key, value_numeric::float AS v, source_reference FROM sandbox_process_parameters WHERE cohort_code = 'CF_P2P' ORDER BY param_key`)).rows;
    const by = Object.fromEntries(rows.map((r) => [r.param_key, r]));
    expect(by.application_fee_nad.v).toBe(500);
    expect(by.max_testing_months.v).toBe(24);
    expect(by.min_operating_capital_months.v).toBe(3);
    expect(by.breach_report_hours.v).toBe(72);
    expect(by.record_retention_years_after_exit.v).toBe(5);
    expect(rows.every((r) => /crowdfunding and P2P Guidance Note|Crowdfunding Guidelines/.test(r.source_reference))).toBe(true);
  });
});

describe('regulatory programmes', () => {
  it('serves the BoN FinTech framework from configuration, with fees at zero and AML never relaxed', async () => {
    const r = (await stack.call(SL, 'GET', '/regulatory-programmes', as(applicant, org))).json;
    expect(r.programmes.map((p: { code: string }) => p.code)).toEqual(['ALLOW_AND_SEE', 'REGULATORY_SANDBOX']);
    expect(r.programmes[1]).toMatchObject({ min_months: 6, max_months: 18 });
    expect(r.outcomes).toHaveLength(5);
    expect(r.policy).toMatchObject({ REAPPLY_AFTER_MONTHS: 6, ADMISSION_FEE_NAD: 0, AML_CFT_RELAXABLE: 0 });
  });
});

describe('cohort KPIs', () => {
  it('counts applications by status per cohort and reports the cohort testing limit', async () => {
    const a = await newApp({ cohort_code: 'CF_P2P', category_code: 'CROWDFUNDING_PLATFORM_OPERATOR' });
    expect(a.status).toBe(201);
    const k = (await stack.call(SL, 'GET', '/cohort-kpis', as(applicant, org))).json;
    const cf = k.cohorts.find((c: { cohort: string }) => c.cohort === 'CF_P2P');
    expect(cf.applications.total).toBeGreaterThanOrEqual(1);
    expect(cf.applications.by_status.DRAFT).toBeGreaterThanOrEqual(1);
    expect(cf.testing.limit_months).toBe(24);
    expect(cf.testing.over_limit).toBe(0);
  });
});
