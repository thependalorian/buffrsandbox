import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** Track assignment and regulator decisions: assigned supervisor only, fresh MFA, instrument and reason, append-only. */
const ROOT = join(process.cwd(), '../..');
const BON_ORG = 'a0000000-0000-4000-8000-000000000020';
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'sandbox-lifecycle-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const SL = 'sandbox-lifecycle-service';
let org: string; let applicant: TestUser; let bon: TestUser; let operator: TestUser;
let appId: string; let regId: string;
const as = (u: TestUser, o: string) => ({ token: u.token, headers: { 'x-org-id': o } });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('decisions');
  applicant = await fx.user('applicant', 'INNOVATOR_USER', org, 'OWNER');
  bon = await fx.user('bon', 'REGULATOR', BON_ORG);
  operator = await fx.user('operator', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID, 'OWNER');
  for (const u of [applicant, bon, operator]) await fx.login(u);
  for (const u of [bon, operator]) await fx.enrolAndVerify(u);
  appId = (await stack.call(SL, 'POST', '/applications', { ...as(applicant, org), body: { title: `decisions ${fx.runId}` } })).json.id;
  await stack.call(SL, 'POST', `/applications/${appId}/regulators`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body: { regulator_code: 'BON' } });
  regId = (await pool.query(`SELECT id FROM regulators WHERE code = 'BON' AND org_id = $1`, [PLATFORM_OPERATOR_ORG_ID])).rows[0].id;
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE application_regulators SET deleted_at = now() WHERE application_id = $1`, [appId]);
  await pool.query(`UPDATE sandbox_applications SET deleted_at = now() WHERE id = $1`, [appId]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('track assignment and regulator decisions', () => {
  const track = { track_code: 'NOTIFICATION', instrument_ref: 'BoN/FT/2026/01', reason: 'low risk notification' };
  const decision = { decision_type_code: 'PROGRAMME_OUTCOME', decision_code: 'LETTER_OF_NO_OBJECTION', instrument_ref: 'BoN/FT/2026/02', reason: 'conditions met' };

  it('refuses the applicant, the operator and a stale MFA session', async () => {
    const body = { regulator_id: regId, ...track };
    expect((await stack.call(SL, 'POST', `/applications/${appId}/track-assignment`, { ...as(applicant, org), body })).status).toBe(403);
    expect((await stack.call(SL, 'POST', `/applications/${appId}/track-assignment`, { ...as(operator, PLATFORM_OPERATOR_ORG_ID), body })).status).toBe(403);
    await fx.setMfaAge(bon, 120);
    expect((await stack.call(SL, 'POST', `/applications/${appId}/regulator-decisions`, { ...as(bon, BON_ORG), body: { regulator_id: regId, ...decision } })).status).toBe(403);
    await fx.setMfaAge(bon, 0);
  });

  it('records a track assignment and moves the track', async () => {
    const r = await stack.call(SL, 'POST', `/applications/${appId}/track-assignment`, { ...as(bon, BON_ORG), body: { regulator_id: regId, ...track } });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    expect((await pool.query(`SELECT track FROM sandbox_applications WHERE id = $1`, [appId])).rows[0].track).toBe('NOTIFICATION');
    const bad = await stack.call(SL, 'POST', `/applications/${appId}/track-assignment`, { ...as(bon, BON_ORG), body: { regulator_id: regId, ...track, track_code: 'NOPE' } });
    expect(bad.json.error).toBe('invalid_track_code');
  });

  it('records a decision with instrument, reason and MFA time; rejects unknown codes and missing instrument', async () => {
    const r = await stack.call(SL, 'POST', `/applications/${appId}/regulator-decisions`, { ...as(bon, BON_ORG), body: { regulator_id: regId, ...decision } });
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    expect((await stack.call(SL, 'POST', `/applications/${appId}/regulator-decisions`, { ...as(bon, BON_ORG), body: { regulator_id: regId, ...decision, decision_code: 'MAYBE' } })).json.error).toBe('invalid_decision_code');
    expect((await stack.call(SL, 'POST', `/applications/${appId}/regulator-decisions`, { ...as(bon, BON_ORG), body: { regulator_id: regId, ...decision, instrument_ref: ' ' } })).json.error).toBe('instrument_ref_and_reason_required');
    const list = (await stack.call(SL, 'GET', `/applications/${appId}/regulator-decisions`, as(applicant, org))).json;
    expect(list.decisions).toHaveLength(1);
    expect(list.decisions[0].mfa_verified_at).toBeTruthy();
    expect(list.track_assignments).toHaveLength(1);
  });
});
