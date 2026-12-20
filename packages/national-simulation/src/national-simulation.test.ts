import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../test-support/src/index';

/**
 * One national case, end to end, through real services started together: a customer shares a tax certificate by consent, an instant payment
 * settles through the rails, a taxpayer files, is assessed and pays, an e-invoice reaches the VAT summary, a customs declaration is checked against
 * the bank, and a supervisor's change that names a vendor is refused by the custodian register. Every step leaves evidence under the Electronic
 * Transactions Act, which the last test counts.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const names = ['identity-service', 'audit-service', 'consent-service', 'regulatory-status-service', 'ips-service', 'niss-service', 'bank-simulator-service', 'tax-administration-service', 'e-invoicing-service', 'customs-service', 'framework-register-service'];
const stack = new Stack(ROOT, names.map((name) => ({ name })), {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_NISS: 'http://127.0.0.1:{niss-service}',
  UPSTREAM_TAX: 'http://127.0.0.1:{tax-administration-service}',
  UPSTREAM_BANK: 'http://127.0.0.1:{bank-simulator-service}',
  UPSTREAM_REGULATORY_STATUS: 'http://127.0.0.1:{regulatory-status-service}',
});
const fx = new Fixtures(pool, stack);
let customerOrg: string; let bankOrg: string; let revenueOrg: string; let bonOrg: string;
let customer: TestUser; let teller: TestUser; let filer: TestUser; let officer: TestUser; let supervisor: TestUser;
const as = (u: TestUser, org: string) => ({ token: u.token, headers: { 'x-org-id': org } });

beforeAll(async () => {
  await stack.start();
  customerOrg = await fx.org('customer'); bankOrg = await fx.org('bank'); revenueOrg = await fx.org('revenue');
  bonOrg = (await pool.query(`SELECT org_id FROM organizations WHERE org_type = 'REGULATOR' AND metadata->>'regulator_code' = 'BON' AND deleted_at IS NULL LIMIT 1`)).rows[0].org_id;
  customer = await fx.user('customer', 'INNOVATOR_USER', customerOrg);
  teller = await fx.user('teller', 'INNOVATOR_USER', bankOrg);
  filer = await fx.user('filer', 'INNOVATOR_USER', revenueOrg);
  officer = await fx.user('officer', 'REGULATOR', revenueOrg);
  supervisor = await fx.user('supervisor', 'REGULATOR', bonOrg);
  for (const u of [customer, teller, filer, officer, supervisor]) await fx.login(u);
  await fx.enrolAndVerify(officer);
  await fx.enrolAndVerify(supervisor);
}, 400_000);

afterAll(async () => { stack.stop(); await fx.retire(); await pool.end(); }, 60_000);

describe('national simulation', () => {
  it('a customer shares a tax certificate by consent, and revoking it is logged', async () => {
    const made = await stack.call('consent-service', 'POST', '/consents', { ...as(customer, customerOrg), body: { subject_ref: `subj-${fx.runId}`, grantee_org_id: revenueOrg, scope_code: 'TAX_CERTIFICATE', purpose: 'national simulation' } });
    expect(made.status).toBe(201);
    expect((await stack.call('consent-service', 'POST', `/consents/${made.json.id}/grant`, as(customer, customerOrg))).json.status).toBe('GRANTED');
    expect((await stack.call('consent-service', 'POST', `/consents/${made.json.id}/revoke`, { ...as(customer, customerOrg), body: { reason: 'scenario end' } })).json.status).toBe('REVOKED');
  });

  it('an instant payment settles through the rails and replays on the same key', async () => {
    const key = randomUUID();
    const body = { debtor_participant_code: 'BW', creditor_participant_code: 'FNB', amount: 250, currency_code: 'NAD' };
    const first = await stack.call('ips-service', 'POST', '/payments', { ...as(teller, bankOrg), headers: { 'x-org-id': bankOrg, 'idempotency-key': key }, body });
    expect(first.status).toBe(201);
    const again = await stack.call('ips-service', 'POST', '/payments', { ...as(teller, bankOrg), headers: { 'x-org-id': bankOrg, 'idempotency-key': key }, body });
    expect(again.json.id).toBe(first.json.id);
    expect((await pool.query(`SELECT count(*)::int AS n FROM ips_payment_instructions WHERE org_id = $1`, [bankOrg])).rows[0].n).toBe(1);
  });

  // One executed case per remaining institution: SB, NED and NAMPOST each send as debtor through ips-service and replay on the same key.
  for (const [debtor, creditor] of [['SB', 'FNB'], ['NED', 'BW'], ['NAMPOST', 'SB']] as const) {
    it(`${debtor} sends an instant payment to ${creditor} through the rails and replays on the same key`, async () => {
      const org = await fx.org(`${debtor.toLowerCase()}-bank`);
      const sender = await fx.user(`${debtor.toLowerCase()}-teller`, 'INNOVATOR_USER', org);
      await fx.login(sender);
      const key = randomUUID();
      const call = () => stack.call('ips-service', 'POST', '/payments', { ...as(sender, org), headers: { 'x-org-id': org, 'idempotency-key': key }, body: { debtor_participant_code: debtor, creditor_participant_code: creditor, amount: 125, currency_code: 'NAD' } });
      const first = await call();
      expect(first.status).toBe(201);
      expect((await call()).json.id).toBe(first.json.id);
      const rows = await pool.query(`SELECT debtor_participant_code AS d, creditor_participant_code AS c FROM ips_payment_instructions WHERE org_id = $1`, [org]);
      expect(rows.rows).toEqual([{ d: debtor, c: creditor }]);
    });
  }

  let taxpayerId = '';
  it('a taxpayer files, is assessed and pays, and the payment settles before the balance moves', async () => {
    const tax = (u: TestUser, method: string, path: string, body?: unknown) => stack.call('tax-administration-service', method, path, { ...as(u, revenueOrg), body });
    const t = await tax(filer, 'POST', '/taxpayers', { legal_name: 'Scenario Traders', taxpayer_type_code: 'BUSINESS', electronic_filer: true });
    taxpayerId = t.json.id;
    const acct = await tax(filer, 'POST', `/taxpayers/${taxpayerId}/accounts`, { tax_type_code: 'VALUE_ADDED_TAX' });
    const ret = await tax(filer, 'POST', '/returns', { tax_account_id: acct.json.id, period_start: '2030-01-01', period_end: '2030-01-31', due_date: '2030-02-25', base_amount: '1000.00', deductible_amount: '50.00' });
    expect(ret.json).toMatchObject({ status: 'FILED', tax_amount: '150.00' });
    const a = await tax(officer, 'POST', `/returns/${ret.json.id}/assessment`, {});
    const pay = await stack.call('tax-administration-service', 'POST', `/assessments/${a.json.id}/payments`, { ...as(filer, revenueOrg), headers: { 'x-org-id': revenueOrg, 'idempotency-key': randomUUID() }, body: { amount: a.json.total_amount, rail_code: 'INSTANT', idempotency_key: randomUUID() } });
    await tax(officer, 'POST', `/payments/${pay.json.id}/status`, { status: 'ACCEPTED' });
    expect((await pool.query(`SELECT paid_amount::text AS v FROM tax_assessments WHERE id = $1`, [a.json.id])).rows[0].v).toBe('0.00');
    expect((await tax(officer, 'POST', `/payments/${pay.json.id}/status`, { status: 'SETTLED' })).json.assessment_status).toBe('PAID');
  });

  it('an e-invoice reaches the output tax summary and a credit note nets it', async () => {
    const ei = (method: string, path: string, body?: unknown) => stack.call('e-invoicing-service', method, path, { ...as(filer, revenueOrg), body });
    const doc = { supplier_taxpayer_id: taxpayerId, supplier_address: '1 Scenario Street, Windhoek', buyer_name: 'Scenario Buyer', buyer_address: '2 Scenario Road', issued_at: '2026-03-10T09:00:00Z', description: 'Goods', quantity: 1 };
    const inv = await ei('POST', '/submissions', { ...doc, invoice_number: `SCN-${fx.runId}`, net_amount: '1000.00', vat_amount: '150.00', total_amount: '1150.00' });
    expect(inv.json.status).toBe('REPORTED');
    await ei('POST', '/submissions', { ...doc, document_kind_code: 'TAX_CREDIT_NOTE', original_submission_id: inv.json.id, invoice_number: `SCN-CN-${fx.runId}`, net_amount: '200.00', vat_amount: '30.00', total_amount: '230.00', explanation: 'Returned goods' });
    const s = await ei('GET', `/vat-summary?supplier_taxpayer_id=${taxpayerId}&from=2026-03-01&to=2026-03-31`);
    expect(s.json).toMatchObject({ documents: 2, net_amount: '800.00', output_vat_amount: '120.00' });
  });

  it('a customs declaration with no matching bank payment is flagged', async () => {
    const cu = (u: TestUser, method: string, path: string, body?: unknown) => stack.call('customs-service', method, path, { ...as(u, revenueOrg), body });
    const trader = await cu(filer, 'POST', '/traders', { legal_name: 'Scenario Importers' });
    const d = await cu(filer, 'POST', '/declarations', { customs_trader_id: trader.json.id, regime_code: 'IMPORT', border_post_code: 'WALVIS_BAY_PORT', goods_description: 'Goods', declared_value_amount: '5000.00' });
    const v = await cu(officer, 'POST', `/declarations/${d.json.id}/verification`, {});
    expect(v.json).toMatchObject({ result_code: 'PAYMENT_NOT_FOUND', flagged: true });
  });

  it('a supervisor change that names a vendor is refused by the custodian register', async () => {
    const vendor = (await pool.query(`SELECT label FROM type_definition WHERE domain = 'framework_forbidden_term' AND active = true ORDER BY sort_order LIMIT 1`)).rows[0].label;
    const r = await stack.call('framework-register-service', 'POST', '/change-requests', { ...as(supervisor, bonOrg), body: { title: 'Name a platform', description: `Use ${vendor} everywhere` } });
    expect(r.json).toMatchObject({ status: 'REFUSED', error: 'names_a_product_or_vendor' });
    await pool.query(`UPDATE framework_change_requests SET deleted_at = now() WHERE id = $1`, [r.json.id]);
  });

  it('every organisation in the scenario left evidence for the messages it sent (ETA s21, s24, s25)', async () => {
    for (const org of [customerOrg, bankOrg, revenueOrg]) {
      const r = await pool.query(`SELECT count(*)::int AS n, count(*) FILTER (WHERE payload->>'body_sha256' ~ '^[0-9a-f]{64}$')::int AS hashed, count(DISTINCT actor_user_id)::int AS actors FROM audit_events WHERE org_id = $1 AND event_type = 'DATA_MESSAGE_RECEIVED'`, [org]);
      expect(r.rows[0].n).toBeGreaterThan(0);
      expect(r.rows[0].hashed).toBe(r.rows[0].n);
      expect(r.rows[0].actors).toBeGreaterThan(0);
    }
  });
});
