import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** Tax invoices, credit notes and debit notes against the Value-Added Tax Act 2000, section 21, 22 and Schedule VI. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'tax-administration-service' }, { name: 'e-invoicing-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  UPSTREAM_TAX: 'http://127.0.0.1:{tax-administration-service}',
});
const fx = new Fixtures(pool, stack);
const EI = 'e-invoicing-service';
let user: TestUser; let org: string; let supplier: string;
let n = 0;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('einvoice');
  user = await fx.user('seller', 'INNOVATOR_USER', org);
  await fx.login(user);
  supplier = (await stack.call('tax-administration-service', 'POST', '/taxpayers', { token: user.token, headers: { 'x-org-id': org }, body: { legal_name: 'Synthetic Seller', taxpayer_type_code: 'BUSINESS' } })).json.id;
}, 300_000);

afterAll(async () => { stack.stop(); await fx.retire(); await pool.end(); }, 60_000);

const send = (extra: Record<string, unknown> = {}) => {
  n += 1;
  return stack.call(EI, 'POST', '/submissions', { token: user.token, headers: { 'x-org-id': org }, body: {
    supplier_taxpayer_id: supplier, supplier_address: '1 Synthetic Street, Windhoek', buyer_name: 'Synthetic Buyer', buyer_address: '2 Synthetic Road, Walvis Bay',
    invoice_number: `INV-${n}`, issued_at: '2026-03-10T09:00:00Z', description: 'Synthetic goods', quantity: 2, net_amount: '1000.00', vat_amount: '150.00', total_amount: '1150.00', ...extra } });
};

describe('electronic tax documents', () => {
  it('reports a tax invoice with every Schedule VI particular and keeps it five years after the tax period', async () => {
    const r = await send();
    expect(r.json).toMatchObject({ status: 'REPORTED', document_kind_code: 'TAX_INVOICE', vat_amount: '150.00' });
    expect(r.json.retain_until).toBe('2031-04-30');
  });

  it('rejects a document that omits the recipient address, the description or the quantity', async () => {
    expect((await send({ buyer_address: '' })).json.failed_rules).toContain('RECIPIENT_PARTICULARS_PRESENT');
    expect((await send({ description: '', quantity: 0 })).json.failed_rules).toContain('DESCRIPTION_AND_QUANTITY_PRESENT');
    expect((await send({ supplier_address: '' })).json.failed_rules).toContain('SUPPLIER_PARTICULARS_PRESENT');
  });

  it('rejects tax that is not 15 percent of the consideration and a duplicate serial number', async () => {
    expect((await send({ vat_amount: '140.00', total_amount: '1140.00' })).json.failed_rules).toContain('VAT_ARITHMETIC_CORRECT');
    await send({ invoice_number: 'DUP-1' });
    expect((await send({ invoice_number: 'DUP-1' })).json.error).toBe('invoice_number_exists');
  });

  it('needs no tax invoice for a cash sale of N$100 or less (section 21(2))', async () => {
    expect((await send({ cash_sale: true, net_amount: '80.00', vat_amount: '12.00', total_amount: '92.00' })).json.error).toBe('tax_invoice_not_required');
  });

  it('issues one credit note per invoice that identifies it, explains the difference and cannot exceed the tax charged', async () => {
    const inv = (await send()).json.id;
    const note = { document_kind_code: 'TAX_CREDIT_NOTE', original_submission_id: inv, net_amount: '200.00', vat_amount: '30.00', total_amount: '230.00', explanation: 'Goods returned' };
    expect((await send({ ...note, explanation: '' })).json.failed_rules).toContain('NOTE_STATES_DIFFERENCE_AND_REASON');
    expect((await send({ ...note, net_amount: '2000.00', vat_amount: '300.00', total_amount: '2300.00' })).json.failed_rules).toContain('NOTE_STATES_DIFFERENCE_AND_REASON');
    expect((await send({ ...note, original_submission_id: undefined })).json.failed_rules).toContain('NOTE_IDENTIFIES_ORIGINAL_SUPPLY');
    expect((await send(note)).json.status).toBe('REPORTED');
    expect((await send(note)).json.failed_rules).toContain('ONE_DOCUMENT_PER_SUPPLY');
  });

  it('nets credit notes and adds debit notes in the output tax summary (section 22)', async () => {
    const inv = (await send({ invoice_number: 'SUM-1', issued_at: '2026-05-05T09:00:00Z' })).json.id;
    await send({ document_kind_code: 'TAX_CREDIT_NOTE', original_submission_id: inv, issued_at: '2026-05-06T09:00:00Z', net_amount: '200.00', vat_amount: '30.00', total_amount: '230.00', explanation: 'Returned' });
    await send({ document_kind_code: 'TAX_DEBIT_NOTE', original_submission_id: inv, issued_at: '2026-05-07T09:00:00Z', net_amount: '100.00', vat_amount: '15.00', total_amount: '115.00', explanation: 'Undercharge' });
    const s = await stack.call(EI, 'GET', `/vat-summary?supplier_taxpayer_id=${supplier}&from=2026-05-01&to=2026-05-31`, { token: user.token, headers: { 'x-org-id': org } });
    expect(s.json).toMatchObject({ documents: 3, net_amount: '900.00', output_vat_amount: '135.00' });
  });
});
