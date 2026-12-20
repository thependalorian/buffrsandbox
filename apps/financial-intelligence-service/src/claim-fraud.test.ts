import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'financial-intelligence-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const FI = 'financial-intelligence-service';
let operator: TestUser;
const as = () => ({ token: operator.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const made: string[] = [];

beforeAll(async () => {
  await stack.start();
  operator = await fx.user('fraud-operator', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID, 'OWNER');
  await fx.login(operator);
  await fx.enrolAndVerify(operator);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE claim_fraud_assessments SET deleted_at = now() WHERE id = ANY($1::uuid[])`, [made]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('Claim fraud detection (G-108)', () => {
  it('assesses a claim and returns a risk score', async () => {
    const r = await stack.call(FI, 'POST', '/claim-fraud-assessments', {
      ...as(),
      body: { claim_ref: `CLM-${Date.now()}`, claimed_amount: 150000, currency_code: 'NAD', policy_start_date: new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10), prior_claims_count: 4, has_documents: false },
    });
    expect(r.status).toBe(201);
    made.push(r.json.id);
    expect(r.json.risk_level_code).toBe('CRITICAL');
    expect(r.json.indicators).toContain('HIGH_AMOUNT');
    expect(r.json.indicators).toContain('SHORT_POLICY_TENURE');
    expect(r.json.indicators).toContain('FREQUENT_CLAIMS');
    expect(r.json.indicators).toContain('MISSING_DOCUMENTS');
  });

  it('rejects a duplicate claim ref', async () => {
    const ref = `CLM-DUP-${Date.now()}`;
    const first = await stack.call(FI, 'POST', '/claim-fraud-assessments', { ...as(), body: { claim_ref: ref, claimed_amount: 1000, currency_code: 'NAD' } });
    expect(first.status).toBe(201);
    made.push(first.json.id);
    const second = await stack.call(FI, 'POST', '/claim-fraud-assessments', { ...as(), body: { claim_ref: ref, claimed_amount: 1000, currency_code: 'NAD' } });
    expect(second.status).toBe(201);
    expect(second.json.error).toBe('assessment_already_exists');
  });

  it('lists and fetches assessments', async () => {
    const list = await stack.call(FI, 'GET', '/claim-fraud-assessments', as());
    expect(list.status).toBe(200);
    expect(Array.isArray(list.json.assessments)).toBe(true);
  });

  it('transitions an assessment with a reason', async () => {
    const ref = `CLM-TR-${Date.now()}`;
    const created = await stack.call(FI, 'POST', '/claim-fraud-assessments', { ...as(), body: { claim_ref: ref, claimed_amount: 500, currency_code: 'NAD' } });
    made.push(created.json.id);
    const t = await stack.call(FI, 'POST', `/claim-fraud-assessments/${created.json.id}/transition`, { ...as(), body: { status: 'CLEARED', reason: 'no fraud found' } });
    expect(t.status).toBe(201);
    expect(t.json.status).toBe('CLEARED');
    const bad = await stack.call(FI, 'POST', `/claim-fraud-assessments/${created.json.id}/transition`, { ...as(), body: { status: 'OPEN', reason: 'x' } });
    expect(bad.json.error).toBe('invalid_transition');
  });

  it('requires claim_ref', async () => {
    const r = await stack.call(FI, 'POST', '/claim-fraud-assessments', { ...as(), body: {} });
    expect(r.json.error).toBe('claim_ref_required');
  });
});
