import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type Res, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const env: Record<string, string> = {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  UPSTREAM_CONSENTS: 'http://127.0.0.1:{consent-service}',
};
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'consent-service' }, { name: 'health-data-service' }], env);
const fx = new Fixtures(pool, stack);
const HEALTH = 'health-data-service';
const NOTE = 'Sandbox simulation. Not a real health record and not evidence of a clinical fact.';
let orgA: string; let userA: TestUser;

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('ins-a');
  userA = await fx.user('ins-a', 'INNOVATOR_USER', orgA);
  await fx.login(userA);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (method: string, path: string, body?: unknown) =>
  stack.call(HEALTH, method, path, { token: userA.token, headers: { 'x-org-id': orgA }, body });
const labelled = (r: Res) => { expect(r.json.simulation).toBe(true); expect(r.json.simulation_note).toBe(NOTE); };

describe('insurance simulation (G-103, G-106)', () => {
  it('labels the health endpoint as a simulation', async () => {
    const h = await stack.call(HEALTH, 'GET', '/health');
    expect(h.status).toBe(200);
    labelled(h);
  });

  it('creates a provider, product, policy and claim and runs the claim lifecycle', async () => {
    const pr = await call('POST', '/insurance-providers', { provider_ref: `P-${Date.now()}`, name: 'Synthetic insurer', provider_type_code: 'INSURER' });
    expect(pr.status).toBe(201); labelled(pr);
    const product = await call('POST', '/insurance-products', { product_ref: `PROD-${Date.now()}`, name: 'Synthetic life cover', product_line_code: 'OMP', product_type_code: 'LIFE_COVER' });
    expect(product.status).toBe(201); labelled(product);
    const memberRef = `M-${Date.now()}`;
    const policy = await call('POST', '/insurance-policies', { policy_ref: `POL-${Date.now()}`, insured_member_ref: memberRef, premium_amount: 100, currency_code: 'NAD' });
    expect(policy.status).toBe(201); labelled(policy);
    const policyId = (policy.json as { id: string }).id;
    const claim = await call('POST', '/insurance-claims', { claim_ref: `CLM-${Date.now()}`, insurance_policy_id: policyId, claim_type_code: 'DEATH', claimed_amount: 100, currency_code: 'NAD' });
    expect(claim.status).toBe(201); labelled(claim);
    const claimId = (claim.json as { id: string }).id;
    const approved = await call('POST', `/insurance-claims/${claimId}/approve`, { approved_amount: 90 });
    expect(approved.status).toBe(201); labelled(approved);
    expect((approved.json as { claim_status_code: string }).claim_status_code).toBe('APPROVED');
    const paid = await call('POST', `/insurance-claims/${claimId}/pay`, {});
    expect(paid.status).toBe(201); labelled(paid);
    expect((paid.json as { claim_status_code: string }).claim_status_code).toBe('PAID');
    const item = await call('POST', `/insurance-claims/${claimId}/items`, { item_code: 'ITEM-1', amount: 50, currency_code: 'NAD' });
    expect(item.status).toBe(201); labelled(item);
    const doc = await call('POST', `/insurance-claims/${claimId}/documents`, { document_type_code: 'ID', file_ref: 'synthetic://doc' });
    expect(doc.status).toBe(201); labelled(doc);
    const list = await call('GET', '/insurance-claims');
    expect(list.status).toBe(200); labelled(list);
  });

  it('rejects a claim with a reason code', async () => {
    const memberRef = `M-${Date.now()}`;
    const policy = await call('POST', '/insurance-policies', { policy_ref: `POL-${Date.now()}`, insured_member_ref: memberRef, premium_amount: 100, currency_code: 'NAD' });
    const policyId = (policy.json as { id: string }).id;
    const claim = await call('POST', '/insurance-claims', { claim_ref: `CLM-${Date.now()}`, insurance_policy_id: policyId, claim_type_code: 'DEATH', claimed_amount: 100, currency_code: 'NAD' });
    const claimId = (claim.json as { id: string }).id;
    const rejected = await call('POST', `/insurance-claims/${claimId}/reject`, { rejection_reason_code: 'INSUFFICIENT_EVIDENCE' });
    expect(rejected.status).toBe(201); labelled(rejected);
    expect((rejected.json as { claim_status_code: string }).claim_status_code).toBe('REJECTED');
  });
});

describe('impairment assessment (G-104)', () => {
  it('creates, scores and finalises an assessment', async () => {
    const created = await call('POST', '/impairment-assessments', { assessment_ref: `IA-${Date.now()}`, insured_member_ref: `M-${Date.now()}`, impairment_type_code: 'FUNCTIONAL_IMPAIRMENT', adl_scale_code: 'FUNCTIONAL_IMPAIRMENT' });
    expect(created.status).toBe(201); labelled(created);
    const id = (created.json as { id: string }).id;
    const scored = await call('POST', `/impairment-assessments/${id}/adl-scores`, { adl_item_code: 'BATHING', score: 2 });
    expect(scored.status).toBe(201); labelled(scored);
    const finalised = await call('POST', `/impairment-assessments/${id}/finalise`, { impairment_level_code: 'MODERATE', outcome_summary: 'synthetic' });
    expect(finalised.status).toBe(201); labelled(finalised);
    expect((finalised.json as { status: string }).status).toBe('FINALISED');
    const list = await call('GET', '/impairment-assessments');
    expect(list.status).toBe(200); labelled(list);
  });
});

describe('investment and retirement (G-105)', () => {
  it('creates a product, fund and account', async () => {
    const product = await call('POST', '/investment-products', { product_ref: `IP-${Date.now()}`, name: 'Synthetic unit trust', product_type_code: 'UNIT_TRUST', currency_code: 'NAD' });
    expect(product.status).toBe(201); labelled(product);
    const fund = await call('POST', '/retirement-funds', { fund_ref: `RF-${Date.now()}`, name: 'Synthetic fund', fund_type_code: 'DEFINED_CONTRIBUTION', currency_code: 'NAD' });
    expect(fund.status).toBe(201); labelled(fund);
    const account = await call('POST', '/investment-accounts', { account_ref: `IA-${Date.now()}`, member_ref: `M-${Date.now()}`, currency_code: 'NAD' });
    expect(account.status).toBe(201); labelled(account);
    const listP = await call('GET', '/investment-products');
    const listF = await call('GET', '/retirement-funds');
    const listA = await call('GET', '/investment-accounts');
    expect(listP.status).toBe(200); expect(listF.status).toBe(200); expect(listA.status).toBe(200);
  });
});

describe('group assurance (G-109)', () => {
  it('creates a scheme and enrols a member', async () => {
    const scheme = await call('POST', '/group-assurance-schemes', { scheme_ref: `GS-${Date.now()}`, name: 'Synthetic scheme', group_type_code: 'GROUP_LIFE', currency_code: 'NAD' });
    expect(scheme.status).toBe(201); labelled(scheme);
    const schemeId = (scheme.json as { id: string }).id;
    const member = await call('POST', `/group-assurance-schemes/${schemeId}/members`, { member_ref: `M-${Date.now()}`, cover_amount: 100, currency_code: 'NAD' });
    expect(member.status).toBe(201); labelled(member);
    const list = await call('GET', '/group-assurance-schemes');
    expect(list.status).toBe(200); labelled(list);
  });
});

describe('severe illness (G-103, G-106)', () => {
  it('creates and lists a condition', async () => {
    const created = await call('POST', '/severe-illness-conditions', { condition_code: `SI-${Date.now()}`, name: 'Synthetic severe illness', category_code: 'CANCER', severity_tier: 'SEVERE' });
    expect(created.status).toBe(201); labelled(created);
    const list = await call('GET', '/severe-illness-conditions');
    expect(list.status).toBe(200); labelled(list);
    const filtered = await call('GET', '/severe-illness-conditions?category_code=CANCER');
    expect(filtered.status).toBe(200); labelled(filtered);
  });
});