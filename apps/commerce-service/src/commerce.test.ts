import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'commerce-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const CS = 'commerce-service';
let operator: TestUser;
const as = () => ({ token: operator.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const made: { merchants: string[]; orders: string[]; frs: string[] } = { merchants: [], orders: [], frs: [] };

beforeAll(async () => {
  await stack.start();
  operator = await fx.user('commerce-op', 'INNOVATOR_USER', PLATFORM_OPERATOR_ORG_ID);
  await fx.login(operator);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`DELETE FROM order_items WHERE order_id = ANY($1::uuid[])`, [made.orders]);
  await pool.query(`DELETE FROM fulfilment_request_status_log WHERE fulfilment_request_id = ANY($1::uuid[])`, [made.frs]);
  await pool.query(`DELETE FROM fulfilment_requests WHERE id = ANY($1::uuid[])`, [made.frs]);
  await pool.query(`DELETE FROM order_status_log WHERE order_id = ANY($1::uuid[])`, [made.orders]);
  await pool.query(`DELETE FROM merchant_orders WHERE id = ANY($1::uuid[])`, [made.orders]);
  await pool.query(`DELETE FROM merchant_status_log WHERE merchant_id = ANY($1::uuid[])`, [made.merchants]);
  await pool.query(`DELETE FROM merchants WHERE id = ANY($1::uuid[])`, [made.merchants]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('Commerce simulation (G-113)', () => {
  it('labels the health endpoint as a simulation', async () => {
    const r = await stack.call(CS, 'GET', '/health');
    expect(r.status).toBe(200);
    expect(r.json.simulation).toBe(true);
  });

  it('creates and lists a merchant', async () => {
    const ref = `M-${Date.now()}`;
    const r = await stack.call(CS, 'POST', '/merchants', { ...as(), body: { merchant_ref: ref, name: 'Synthetic merchant', merchant_type_code: 'RETAIL', region_code: 'KH' } });
    expect(r.status).toBe(201);
    expect(r.json.status).toBe('ACTIVE');
    made.merchants.push(r.json.id);
    const list = await stack.call(CS, 'GET', '/merchants', as());
    expect(list.status).toBe(200);
    expect(Array.isArray(list.json.merchants)).toBe(true);
  });

  it('creates an order, adds an item and transitions status', async () => {
    const mref = `M2-${Date.now()}`;
    const m = await stack.call(CS, 'POST', '/merchants', { ...as(), body: { merchant_ref: mref, name: 'M2', merchant_type_code: 'RETAIL' } });
    made.merchants.push(m.json.id);
    const oref = `O-${Date.now()}`;
    const o = await stack.call(CS, 'POST', '/orders', { ...as(), body: { order_ref: oref, merchant_id: m.json.id, customer_ref: 'C-1', currency_code: 'NAD' } });
    expect(o.status).toBe(201);
    made.orders.push(o.json.id);
    const item = await stack.call(CS, 'POST', `/orders/${o.json.id}/items`, { ...as(), body: { sku: 'SKU-1', description: 'Widget', quantity: 2, unit_price: '50.00', currency_code: 'NAD' } });
    expect(item.status).toBe(201);
    const got = await stack.call(CS, 'GET', `/orders/${o.json.id}`, as());
    expect(got.status).toBe(200);
    expect(Array.isArray(got.json.items)).toBe(true);
    const t = await stack.call(CS, 'POST', `/orders/${o.json.id}/transition`, { ...as(), body: { status: 'PLACED', reason: 'placed' } });
    expect(t.status).toBe(201);
    expect(t.json.new_status).toBe('PLACED');
    const bad = await stack.call(CS, 'POST', `/orders/${o.json.id}/transition`, { ...as(), body: { status: 'FULFILLED', reason: 'skip' } });
    expect(bad.status).toBe(409);
    expect(bad.json.error).toBe('invalid_transition');
  });

  it('creates and transitions a fulfilment request', async () => {
    const oref = `O2-${Date.now()}`;
    const o = await stack.call(CS, 'POST', '/orders', { ...as(), body: { order_ref: oref } });
    made.orders.push(o.json.id);
    const fr = await stack.call(CS, 'POST', '/fulfilment-requests', { ...as(), body: { request_ref: `FR-${Date.now()}`, order_id: o.json.id, notes: 'ship it' } });
    expect(fr.status).toBe(201);
    made.frs.push(fr.json.id);
    const tr = await stack.call(CS, 'POST', `/fulfilment-requests/${fr.json.id}/transition`, { ...as(), body: { status: 'ACCEPTED', reason: 'accepted' } });
    expect(tr.status).toBe(201);
    expect(tr.json.new_status).toBe('ACCEPTED');
    const bad = await stack.call(CS, 'POST', `/fulfilment-requests/${fr.json.id}/transition`, { ...as(), body: { status: 'COMPLETED', reason: 'skip' } });
    expect(bad.status).toBe(409);
    expect(bad.json.error).toBe('invalid_transition');
  });

  it('refuses without a session', async () => {
    const r = await stack.call(CS, 'GET', '/merchants');
    expect([401, 403]).toContain(r.status);
  });
});
