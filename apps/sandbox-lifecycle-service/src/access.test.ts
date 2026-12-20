import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * Who may reach a sandbox application: its applicant, the supervisors assigned to it, and the platform
 * operator (who can see and run platform tasks but never decides). Everyone else gets "not found".
 */
const ROOT = join(process.cwd(), '../..');
const BON_ORG = 'a0000000-0000-4000-8000-000000000020';
const NAMFISA_ORG = 'a0000000-0000-4000-8000-000000000021';
const NAMRA_ORG = 'a0000000-0000-4000-8000-000000000023';
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'sandbox-lifecycle-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const SL = 'sandbox-lifecycle-service';
let orgA: string; let orgB: string;
let applicant: TestUser; let stranger: TestUser; let bon: TestUser; let namfisa: TestUser; let operator: TestUser;
let appId: string;
const as = (u: TestUser, org: string) => ({ token: u.token, headers: { 'x-org-id': org } });

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('app-a');
  orgB = await fx.org('app-b');
  applicant = await fx.user('applicant', 'INNOVATOR_USER', orgA, 'OWNER');
  stranger = await fx.user('stranger', 'INNOVATOR_USER', orgB, 'OWNER');
  bon = await fx.user('bon', 'REGULATOR', BON_ORG);
  namfisa = await fx.user('namfisa', 'REGULATOR', NAMFISA_ORG);
  operator = await fx.user('operator', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID, 'OWNER');
  for (const u of [applicant, stranger, bon, namfisa, operator]) await fx.login(u);
  for (const u of [bon, namfisa, operator]) await fx.enrolAndVerify(u);
  const created = await stack.call(SL, 'POST', '/applications', { ...as(applicant, orgA), body: { title: `access-test ${fx.runId}` } });
  expect(created.status).toBe(201);
  appId = created.json.id;
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE application_regulators SET deleted_at = now() WHERE application_id = $1`, [appId]);
  await pool.query(`UPDATE sandbox_applications SET deleted_at = now() WHERE id = $1`, [appId]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('sandbox application access', () => {
  it('the applicant and the operator can read it; another organisation and an unassigned supervisor cannot', async () => {
    expect((await stack.call(SL, 'GET', `/applications/${appId}`, as(applicant, orgA))).json.id).toBe(appId);
    expect((await stack.call(SL, 'GET', `/applications/${appId}`, as(operator, PLATFORM_OPERATOR_ORG_ID))).json.id).toBe(appId);
    for (const [u, org] of [[stranger, orgB], [bon, BON_ORG], [namfisa, NAMFISA_ORG]] as Array<[TestUser, string]>) {
      expect((await stack.call(SL, 'GET', `/applications/${appId}`, as(u, org))).json.error, org).toBe('application_not_found');
    }
    expect((await stack.call(SL, 'GET', `/applications/${appId}`, {})).status).toBe(401);
  });

  it('assigning BoN opens the application to BoN and still not to NAMFISA', async () => {
    const assigned = await stack.call(SL, 'POST', `/applications/${appId}/regulators`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body: { regulator_code: 'BON' } });
    expect(assigned.json.review_status).toBe('PENDING');
    expect((await stack.call(SL, 'GET', `/applications/${appId}`, as(bon, BON_ORG))).json.id).toBe(appId);
    expect((await stack.call(SL, 'GET', `/applications/${appId}`, as(namfisa, NAMFISA_ORG))).json.error).toBe('application_not_found');
    expect((await stack.call(SL, 'GET', `/applications/${appId}/supervisor-positions`, as(namfisa, NAMFISA_ORG))).json.error).toBe('application_not_found');
  });

  it('only the assigned supervisor decides, only for its own regulator, and the operator never does', async () => {
    const regId = (await pool.query(`SELECT id FROM regulators WHERE code = 'BON' AND org_id = $1`, [PLATFORM_OPERATOR_ORG_ID])).rows[0].id;
    const review = { review_status: 'IN_REVIEW', reason: 'started' };
    expect((await stack.call(SL, 'POST', `/applications/${appId}/regulators/${regId}/review`, { ...as(namfisa, NAMFISA_ORG), body: review })).json.error).toBe('assignment_not_found');
    expect((await stack.call(SL, 'POST', `/applications/${appId}/regulators/${regId}/review`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body: review })).json.error).toBe('assignment_not_found');
    expect((await stack.call(SL, 'POST', `/applications/${appId}/regulators/${regId}/review`, { ...as(bon, BON_ORG), body: review })).json.review_status).toBe('IN_REVIEW');
    const asked = await stack.call(SL, 'POST', `/applications/${appId}/request-info`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body: { note: 'x' } });
    expect(asked.status).toBe(403);
    expect(asked.json.error).toBe('not_permitted_for_this_application');
    expect((await stack.call(SL, 'POST', `/applications/${appId}/request-info`, { ...as(namfisa, NAMFISA_ORG), body: { note: 'x' } })).json.error).toBe('application_not_found');
    expect((await stack.call(SL, 'POST', `/applications/${appId}/request-info`, { ...as(bon, BON_ORG), body: { note: 'please add the business plan' } })).json.info_requested_at).toBeTruthy();
  });

  it('the applicant\'s own acts are not open to the supervisor, and the applicant cannot decide', async () => {
    expect((await stack.call(SL, 'POST', `/applications/${appId}/info-received`, as(bon, BON_ORG))).status).toBe(403);
    expect((await stack.call(SL, 'POST', `/applications/${appId}/info-received`, as(stranger, orgB))).json.error).toBe('application_not_found');
    expect((await stack.call(SL, 'POST', `/applications/${appId}/info-received`, as(applicant, orgA))).json.info_requested_at).toBeNull();
    expect((await stack.call(SL, 'POST', `/applications/${appId}/request-info`, { ...as(applicant, orgA), body: {} })).status).toBe(403);
  });

  it('SUBMITTED fails closed without an ACTIVE innovator_profile, then succeeds once one exists', async () => {
    const created = await stack.call(SL, 'POST', '/applications', { ...as(applicant, orgA), body: { title: `profile-gate ${fx.runId}` } });
    expect(created.status).toBe(201);
    const id = created.json.id;
    const refused = await stack.call(SL, 'POST', `/applications/${id}/transition`, { ...as(applicant, orgA), body: { status: 'SUBMITTED' } });
    expect(refused.json.error).toBe('innovator_profile_required');
    await pool.query(
      `INSERT INTO innovator_profile (id, org_id, legal_form, status, country_code)
       VALUES ($1, $2, 'INDIVIDUAL', 'ACTIVE', 'NA')`,
      [randomUUID(), orgA],
    );
    const next = await stack.call(SL, 'POST', `/applications/${id}/transition`, { ...as(applicant, orgA), body: { status: 'SUBMITTED' } });
    // No regulators assigned → requirements gate is empty; profile was the only blocker.
    expect(next.json.error).toBeUndefined();
    expect(next.json.status).toBe('SUBMITTED');
    await pool.query(`UPDATE sandbox_applications SET deleted_at = now() WHERE id = $1`, [id]);
    await pool.query(`UPDATE innovator_profile SET deleted_at = now() WHERE org_id = $1 AND deleted_at IS NULL`, [orgA]);
  });

  it('NamRA is a participating authority: it cannot be assigned, and a stray assignment gives it no supervisor rights', async () => {
    const namra = await fx.user('namra', 'REGULATOR', NAMRA_ORG);
    await fx.login(namra);
    await fx.enrolAndVerify(namra);
    const refused = await stack.call(SL, 'POST', `/applications/${appId}/regulators`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body: { regulator_code: 'NAMRA' } });
    expect(refused.json.error).toBe('participant_authority_not_assignable');
    const regId = (await pool.query(`SELECT id FROM regulators WHERE code = 'NAMRA' AND org_id = $1`, [PLATFORM_OPERATOR_ORG_ID])).rows[0].id;
    await pool.query(
      `INSERT INTO application_regulators (id, org_id, application_id, regulator_id, review_status) VALUES ($1, $2, $3, $4, 'PENDING')`,
      [randomUUID(), orgA, appId, regId],
    );
    expect((await stack.call(SL, 'GET', `/applications/${appId}`, as(namra, NAMRA_ORG))).json.error).toBe('application_not_found');
    const reviewed = await stack.call(SL, 'POST', `/applications/${appId}/regulators/${regId}/review`, { ...as(namra, NAMRA_ORG), body: { review_status: 'IN_REVIEW', reason: 'x' } });
    expect(reviewed.json.review_status).toBeUndefined();
  });
});
