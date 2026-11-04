import http from 'node:http';
import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * Declarations are assessed and released step by step, and the trade verification reconciles each against the bank payment that carries its
 * Unique Consignment Reference. The bank is a local stand-in that serves the shape bank-simulator-service returns.
 */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const env: Record<string, string> = {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
};
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'customs-service' }], env);
const fx = new Fixtures(pool, stack);
const CUSTOMS = 'customs-service';
let broker: TestUser; let authority: TestUser; let org: string; let traderId: string;
let bankRows: Array<{ id: string; amount: string; description: string }> = [];
const bank = http.createServer((_req, res) => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ data: bankRows })); });

beforeAll(async () => {
  await new Promise<void>((resolve) => bank.listen(0, '127.0.0.1', resolve));
  env.UPSTREAM_BANK = `http://127.0.0.1:${(bank.address() as { port: number }).port}`;
  await stack.start();
  org = await fx.org('customs');
  broker = await fx.user('broker', 'INNOVATOR_USER', org);
  authority = await fx.user('officer', 'REGULATOR', org);
  for (const u of [broker, authority]) await fx.login(u);
  await fx.enrolAndVerify(authority);
}, 300_000);

afterAll(async () => {
  stack.stop();
  bank.close();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (u: TestUser, method: string, path: string, body?: unknown) => stack.call(CUSTOMS, method, path, { token: u.token, headers: { 'x-org-id': org }, body });
const lodge = (value: string, regime = 'IMPORT', post = 'WALVIS_BAY_PORT') => call(broker, 'POST', '/declarations', { customs_trader_id: traderId, regime_code: regime, border_post_code: post, goods_description: 'Synthetic goods', declared_value_amount: value });

describe('customs and trade verification', () => {
  it('registers a trader and lodges a declaration with a Unique Consignment Reference', async () => {
    const t = await call(broker, 'POST', '/traders', { legal_name: 'Synthetic Importers', approved_exporter: true });
    expect(t.json.trader_ref).toMatch(/^SIM-TR-/);
    traderId = t.json.id;
    const d = await lodge('1000.00');
    expect(d.json).toMatchObject({ status: 'LODGED', declared_value_amount: '1000.00' });
    expect(d.json.unique_consignment_ref).toMatch(/^SIM-UCR-/);
  });

  it('refuses an unknown border post and a missing value', async () => {
    expect((await lodge('1000.00', 'IMPORT', 'NOWHERE')).json.error).toBe('invalid_border_post_code');
    expect((await lodge('0.00')).json.error).toBe('declared_value_and_goods_description_required');
  });

  it('assesses duties from stated rates and the standard value added tax rate, and refuses a non-authority', async () => {
    const d = await lodge('1000.00');
    expect((await call(broker, 'POST', `/declarations/${d.json.id}/assessment`, { duties: [] })).status).toBe(403);
    const a = await call(authority, 'POST', `/declarations/${d.json.id}/assessment`, { duties: [{ duty_type_code: 'IMPORT_DUTY', rate_percent: '10' }, { duty_type_code: 'VALUE_ADDED_TAX_ON_IMPORT' }] });
    expect(a.json).toMatchObject({ status: 'ASSESSED', total_duty_amount: '250.00' });
    expect((await call(authority, 'POST', `/declarations/${d.json.id}/assessment`, { duties: [] })).json.error).toBe('invalid_transition');
  });

  it('records each step as an immutable event and refuses a jump', async () => {
    const d = await lodge('500.00', 'IMPORT', 'TRANS_KALAHARI_MAMUNO');
    await call(authority, 'POST', `/declarations/${d.json.id}/assessment`, { duties: [] });
    expect((await call(authority, 'POST', `/declarations/${d.json.id}/status`, { status: 'RELEASED' })).json.error).toBe('invalid_transition');
    for (const status of ['PAID', 'RELEASED']) expect((await call(authority, 'POST', `/declarations/${d.json.id}/status`, { status })).json.status).toBe(status);
    const g = await call(broker, 'GET', `/declarations/${d.json.id}`);
    expect(g.json.events.map((e: { event_code: string }) => e.event_code)).toEqual(['LODGED', 'ASSESSED', 'PAID', 'RELEASED']);
    expect((await call(broker, 'GET', '/time-release')).json.port_of_walvis_bay_reference_minutes).toBe(27812);
  });

  it('matches, mismatches and flags undervaluation against the bank payment', async () => {
    const a = await lodge('1000.00'); const b = await lodge('800.00'); const c = await lodge('1000.00'); const d = await lodge('1000.00');
    bankRows = [
      { id: randomUUID(), amount: '1000.00', description: `Customs ${a.json.unique_consignment_ref}` },
      { id: randomUUID(), amount: '1000.00', description: `Customs ${b.json.unique_consignment_ref}` },
      { id: randomUUID(), amount: '900.00', description: `Customs ${c.json.unique_consignment_ref}` },
    ];
    const run = async (r: { json: { id: string } }) => (await call(authority, 'POST', `/declarations/${r.json.id}/verification`, {})).json;
    expect(await run(a)).toMatchObject({ result_code: 'MATCHED', flagged: false, variance_amount: '0.00' });
    expect(await run(b)).toMatchObject({ result_code: 'UNDERVALUATION_SUSPECTED', flagged: true, variance_amount: '200.00' });
    expect(await run(c)).toMatchObject({ result_code: 'AMOUNT_MISMATCH', flagged: true, variance_amount: '-100.00' });
    expect(await run(d)).toMatchObject({ result_code: 'PAYMENT_NOT_FOUND', flagged: true });
  });

  it('flags export proceeds that are overdue, then clears them on repatriation', async () => {
    const d = await lodge('2000.00', 'EXPORT', 'KATIMA_MULILO');
    await call(authority, 'POST', `/declarations/${d.json.id}/assessment`, { duties: [] });
    await call(authority, 'POST', `/declarations/${d.json.id}/status`, { status: 'PAID' });
    const released = await call(authority, 'POST', `/declarations/${d.json.id}/status`, { status: 'RELEASED' });
    expect(released.json.export_proceeds_id).toBeTruthy();
    bankRows = [];
    const overdue = await call(authority, 'POST', `/declarations/${d.json.id}/verification`, { as_at: '2099-01-01' });
    expect(overdue.json.result_code).toBe('EXPORT_PROCEEDS_OUTSTANDING');
    const half = await call(authority, 'POST', `/export-proceeds/${released.json.export_proceeds_id}/receipt`, { amount: '500.00' });
    expect(half.json).toMatchObject({ status: 'PART_RECEIVED', received_amount: '500.00' });
    expect((await call(authority, 'POST', `/export-proceeds/${released.json.export_proceeds_id}/receipt`, { amount: '1500.00' })).json.status).toBe('REPATRIATED');
  });
});
