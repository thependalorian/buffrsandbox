import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * A synthetic taxpayer files, is assessed, pays, is reversed, claims a refund, enrols in an amnesty window and receives clearance.
 * Authority acts need a regulator or platform admin user. Accepted is not settled, and a reversal is a new row.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'tax-administration-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const TAX = 'tax-administration-service';
let filer: TestUser; let authority: TestUser; let org: string;
let taxpayerId: string; let accountId: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('tax');
  filer = await fx.user('filer', 'INNOVATOR_USER', org);
  authority = await fx.user('authority', 'REGULATOR', org);
  for (const u of [filer, authority]) await fx.login(u);
  await fx.enrolAndVerify(authority);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (u: TestUser, method: string, path: string, body?: unknown) => stack.call(TAX, method, path, { token: u.token, headers: { 'x-org-id': org }, body });
const money = async (sql: string, id: string) => (await pool.query(sql, [id])).rows[0].v as string;
let period = 0;
const file = (extra: Record<string, unknown> = {}) => {
  period += 1;
  const month = String(period).padStart(2, '0');
  return call(filer, 'POST', '/returns', { tax_account_id: accountId, period_start: `2030-${month}-01`, period_end: `2030-${month}-28`, due_date: '2031-01-31', base_amount: '1000.00', deductible_amount: '50.00', ...extra });
};

describe('tax administration', () => {
  it('registers a synthetic taxpayer and opens a value added tax account', async () => {
    const t = await call(filer, 'POST', '/taxpayers', { legal_name: 'Synthetic Traders', taxpayer_type_code: 'BUSINESS', electronic_filer: true });
    expect(t.status).toBe(201);
    expect(t.json.taxpayer_ref).toMatch(/^SIM-TP-/);
    taxpayerId = t.json.id;
    const a = await call(filer, 'POST', `/taxpayers/${taxpayerId}/accounts`, { tax_type_code: 'VALUE_ADDED_TAX' });
    expect(a.status).toBe(201);
    accountId = a.json.id;
  });

  it('computes value added tax at the standard rate to the cent', async () => {
    const r = await file();
    expect(r.json).toMatchObject({ status: 'FILED', tax_amount: '150.00', net_amount: '100.00' });
  });

  it('asks the filer to state the tax for a tax type the sandbox holds no rate for', async () => {
    const other = await call(filer, 'POST', `/taxpayers/${taxpayerId}/accounts`, { tax_type_code: 'STAMP_DUTY' });
    const r = await call(filer, 'POST', '/returns', { tax_account_id: other.json.id, period_start: '2030-01-01', period_end: '2030-01-31', due_date: '2031-01-31', base_amount: '500.00' });
    expect(r.json.error).toBe('tax_amount_required_for_this_tax_type');
  });

  it('refuses an assessment by someone who is not the authority', async () => {
    const ret = (await pool.query(`SELECT id FROM tax_returns WHERE org_id = $1 ORDER BY created_at LIMIT 1`, [org])).rows[0].id;
    expect((await call(filer, 'POST', `/returns/${ret}/assessment`, {})).status).toBe(403);
  });

  let assessmentId: string; let paymentId: string;
  it('assesses the return with capital, penalty and interest', async () => {
    const ret = (await pool.query(`SELECT id FROM tax_returns WHERE org_id = $1 ORDER BY created_at LIMIT 1`, [org])).rows[0].id;
    const a = await call(authority, 'POST', `/returns/${ret}/assessment`, { penalty_amount: '10.00', interest_amount: '5.00' });
    expect(a.json).toMatchObject({ status: 'ISSUED', capital_amount: '100.00', total_amount: '115.00' });
    assessmentId = a.json.id;
  });

  it('keeps accepted and settled apart: only settlement changes the balance', async () => {
    const key = randomUUID();
    const p = await call(filer, 'POST', `/assessments/${assessmentId}/payments`, { amount: '115.00', rail_code: 'INSTANT', idempotency_key: key });
    expect(p.json.status).toBe('INITIATED');
    paymentId = p.json.id;
    expect((await call(filer, 'POST', `/assessments/${assessmentId}/payments`, { amount: '115.00', rail_code: 'INSTANT', idempotency_key: key })).json).toMatchObject({ id: paymentId, idempotent: true });
    expect((await call(authority, 'POST', `/payments/${paymentId}/status`, { status: 'ACCEPTED' })).json.status).toBe('ACCEPTED');
    expect(await money(`SELECT paid_amount::text AS v FROM tax_assessments WHERE id = $1`, assessmentId)).toBe('0.00');
    expect((await call(authority, 'POST', `/payments/${paymentId}/status`, { status: 'INITIATED' })).json.error).toBe('invalid_transition');
    const settled = await call(authority, 'POST', `/payments/${paymentId}/status`, { status: 'SETTLED' });
    expect(settled.json).toMatchObject({ status: 'SETTLED', paid_amount: '115.00', assessment_status: 'PAID' });
  });

  it('refuses a payment against an assessment that is already paid', async () => {
    expect((await call(filer, 'POST', `/assessments/${assessmentId}/payments`, { amount: '1.00', rail_code: 'INSTANT', idempotency_key: randomUUID() })).json.error).toBe('assessment_not_payable');
  });

  it('reverses a settled payment as a new row and leaves the original untouched', async () => {
    const rev = await call(authority, 'POST', `/payments/${paymentId}/reversal`);
    expect(rev.json).toMatchObject({ status: 'SETTLED', reverses_payment_id: paymentId, paid_amount: '0.00', assessment_status: 'ISSUED' });
    expect(await money(`SELECT status AS v FROM tax_payments WHERE id = $1`, paymentId)).toBe('SETTLED');
    expect((await call(authority, 'POST', `/payments/${paymentId}/reversal`)).json.error).toBe('already_reversed');
  });

  it('moves a refund claim through verification and refuses a jump', async () => {
    const r = await file({ deductible_amount: '400.00' });
    expect(r.json.net_amount).toBe('-250.00');
    const claim = await call(filer, 'POST', `/returns/${r.json.id}/refund-claim`);
    expect(claim.json).toMatchObject({ status: 'CLAIMED', amount: '250.00' });
    expect((await call(authority, 'POST', `/refunds/${claim.json.id}/decision`, { status: 'PAID', payout_transaction_id: randomUUID() })).json.error).toBe('invalid_transition');
    for (const status of ['UNDER_VERIFICATION', 'APPROVED']) expect((await call(authority, 'POST', `/refunds/${claim.json.id}/decision`, { status })).json.status).toBe(status);
    expect((await call(authority, 'POST', `/refunds/${claim.json.id}/decision`, { status: 'PAID' })).json.error).toBe('payout_transaction_id_required');
    expect((await call(authority, 'POST', `/refunds/${claim.json.id}/decision`, { status: 'PAID', payout_transaction_id: randomUUID() })).json.status).toBe('PAID');
  });

  it('writes off penalty and interest under an amnesty window once the capital is settled', async () => {
    const r = await file({ deductible_amount: '50.00' });
    const a = await call(authority, 'POST', `/returns/${r.json.id}/assessment`, { penalty_amount: '30.00', interest_amount: '20.00', due_date: '2030-01-01' });
    expect(a.json.total_amount).toBe('150.00');
    const id = a.json.id;
    expect((await call(authority, 'POST', `/assessments/${id}/arrears`, { as_at: '2029-12-31' })).json.error).toBe('not_past_due');
    expect((await call(authority, 'POST', `/assessments/${id}/arrears`, { as_at: '2030-06-01' })).json.status).toBe('IN_ARREARS');
    expect((await call(filer, 'POST', `/assessments/${id}/amnesty`, { window_start: '2030-06-01', window_end: '2030-12-31', as_at: '2031-03-01' })).json.error).toBe('amnesty_window_closed');
    const e = await call(filer, 'POST', `/assessments/${id}/amnesty`, { window_start: '2030-06-01', window_end: '2030-12-31', as_at: '2030-07-01' });
    expect(e.json).toMatchObject({ status: 'ENROLLED', capital_due_amount: '100.00' });
    expect((await call(authority, 'POST', `/amnesty-enrolments/${e.json.id}/settle`)).json.error).toBe('capital_not_settled');
    const p = await call(filer, 'POST', `/assessments/${id}/payments`, { amount: '100.00', rail_code: 'ON_US', idempotency_key: randomUUID() });
    await call(authority, 'POST', `/payments/${p.json.id}/status`, { status: 'ACCEPTED' });
    await call(authority, 'POST', `/payments/${p.json.id}/status`, { status: 'SETTLED' });
    expect((await call(authority, 'POST', `/amnesty-enrolments/${e.json.id}/settle`)).json).toMatchObject({ status: 'WAIVER_APPLIED', waived_penalty_amount: '30.00', waived_interest_amount: '20.00' });
    expect(await money(`SELECT status AS v FROM tax_assessments WHERE id = $1`, id)).toBe('SETTLED_UNDER_AMNESTY');
  });

  it('refuses clearance while an assessment is open, then issues it', async () => {
    expect((await call(authority, 'POST', `/taxpayers/${taxpayerId}/clearance`)).json.error).toBe('outstanding_assessments');
    await pool.query(`UPDATE tax_assessments SET status = 'PAID' WHERE org_id = $1 AND status = 'ISSUED'`, [org]);
    const c = await call(authority, 'POST', `/taxpayers/${taxpayerId}/clearance`);
    expect(c.status).toBe(201);
    expect(c.json.certificate_number).toMatch(/^SIM-TC-/);
    expect(c.json.content_sha256).toMatch(/^[0-9a-f]{64}$/);
  });

  it('reports the compliance indicators beside the published targets', async () => {
    const k = await call(filer, 'GET', '/kpis');
    expect(k.json.registered_taxpayers).toBe(1);
    expect(k.json.published_targets.map((t: { code: string }) => t.code)).toEqual(expect.arrayContaining(['ON_TIME_FILING_RATE', 'ON_TIME_PAYMENT_RATE']));
  });
});
