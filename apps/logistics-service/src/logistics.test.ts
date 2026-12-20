import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'logistics-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' });
const fx = new Fixtures(pool, stack);
const LS = 'logistics-service';
let operator: TestUser;
const as = () => ({ token: operator.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const made: { warehouses: string[]; shipments: string[]; deliveries: string[]; returns: string[]; parcels: string[]; manifests: string[] } = { warehouses: [], shipments: [], deliveries: [], returns: [], parcels: [], manifests: [] };

beforeAll(async () => { await stack.start(); operator = await fx.user('logistics-op', 'INNOVATOR_USER', PLATFORM_OPERATOR_ORG_ID); await fx.login(operator); }, 300_000);
afterAll(async () => {
  stack.stop();
  await pool.query(`DELETE FROM return_status_log WHERE return_id = ANY($1::uuid[])`, [made.returns]);
  await pool.query(`DELETE FROM returns WHERE id = ANY($1::uuid[])`, [made.returns]);
  await pool.query(`DELETE FROM delivery_status_log WHERE delivery_id = ANY($1::uuid[])`, [made.deliveries]);
  await pool.query(`DELETE FROM deliveries WHERE id = ANY($1::uuid[])`, [made.deliveries]);
  await pool.query(`DELETE FROM shipment_status_log WHERE shipment_id = ANY($1::uuid[])`, [made.shipments]);
  await pool.query(`DELETE FROM manifest_status_log WHERE manifest_id = ANY($1::uuid[])`, [made.manifests]);
  await pool.query(`DELETE FROM manifests WHERE id = ANY($1::uuid[])`, [made.manifests]);
  await pool.query(`DELETE FROM parcel_status_log WHERE parcel_id = ANY($1::uuid[])`, [made.parcels]);
  await pool.query(`DELETE FROM parcels WHERE shipment_id = ANY($1::uuid[])`, [made.shipments]);
  await pool.query(`DELETE FROM shipments WHERE id = ANY($1::uuid[])`, [made.shipments]);
  await pool.query(`DELETE FROM inventory_status_log WHERE inventory_item_id IN (SELECT id FROM inventory_items WHERE org_id=$1)`, [PLATFORM_OPERATOR_ORG_ID]);
  await pool.query(`DELETE FROM inventory_items WHERE org_id=$1`, [PLATFORM_OPERATOR_ORG_ID]);
  await pool.query(`DELETE FROM warehouse_status_log WHERE warehouse_id = ANY($1::uuid[])`, [made.warehouses]);
  await pool.query(`DELETE FROM warehouses WHERE id = ANY($1::uuid[])`, [made.warehouses]);
  await fx.retire(); await pool.end();
}, 60_000);

describe('Logistics simulation (G-114 to G-119)', () => {
  it('labels health as simulation', async () => {
    const r = await stack.call(LS, 'GET', '/health'); expect(r.status).toBe(200); expect(r.json.simulation).toBe(true);
  });
  it('creates a warehouse and inventory item', async () => {
    const w = await stack.call(LS, 'POST', '/warehouses', { ...as(), body: { warehouse_ref: `W-${Date.now()}`, name: 'Windhoek warehouse', region_code: 'KH' } });
    expect(w.status).toBe(201); made.warehouses.push(w.json.id);
    const inv = await stack.call(LS, 'POST', '/inventory', { ...as(), body: { sku: `SKU-${Date.now()}`, description: 'Widget', warehouse_id: w.json.id, quantity: 10 } });
    expect(inv.status).toBe(201);
  });
  it('creates a shipment, parcel and transitions status', async () => {
    const s = await stack.call(LS, 'POST', '/shipments', { ...as(), body: { shipment_ref: `SH-${Date.now()}`, origin_region: 'KH', destination_region: 'ER', service_type_code: 'DOMESTIC_PARCEL', quoted_amount: '120.00' } });
    expect(s.status).toBe(201); made.shipments.push(s.json.id);
    const p = await stack.call(LS, 'POST', '/parcels', { ...as(), body: { parcel_ref: `P-${Date.now()}`, shipment_id: s.json.id, weight_kg: '2.5' } });
    expect(p.status).toBe(201); made.parcels.push(p.json.id);
    const t = await stack.call(LS, 'POST', `/shipments/${s.json.id}/transition`, { ...as(), body: { status: 'BOOKED', reason: 'booked' } });
    expect(t.status).toBe(201); expect(t.json.new_status).toBe('BOOKED');
    const bad = await stack.call(LS, 'POST', `/shipments/${s.json.id}/transition`, { ...as(), body: { status: 'DELIVERED', reason: 'skip' } });
    expect(bad.status).toBe(409); expect(bad.json.error).toBe('invalid_transition');
  });
  it('creates a delivery and transitions to delivered', async () => {
    const s = await stack.call(LS, 'POST', '/shipments', { ...as(), body: { shipment_ref: `SH2-${Date.now()}` } });
    made.shipments.push(s.json.id);
    const d = await stack.call(LS, 'POST', '/deliveries', { ...as(), body: { delivery_ref: `D-${Date.now()}`, shipment_id: s.json.id, attempt_no: 1, cold_chain: true, temperature_min_c: '2', temperature_max_c: '8' } });
    expect(d.status).toBe(201); made.deliveries.push(d.json.id);
    const t = await stack.call(LS, 'POST', `/deliveries/${d.json.id}/transition`, { ...as(), body: { status: 'DELIVERED', reason: 'delivered', proof_of_delivery_ref: 'POD-1' } });
    expect(t.status).toBe(201); expect(t.json.new_status).toBe('DELIVERED');
    const bad = await stack.call(LS, 'POST', `/deliveries/${d.json.id}/transition`, { ...as(), body: { status: 'ATTEMPTED', reason: 'reopen' } });
    expect(bad.status).toBe(409); expect(bad.json.error).toBe('invalid_transition');
  });
  it('creates a vehicle and manifest', async () => {
    const v = await stack.call(LS, 'POST', '/vehicles', { ...as(), body: { vehicle_ref: `V-${Date.now()}`, registration: 'N-123', vehicle_type: 'VAN', region_code: 'KH' } });
    expect(v.status).toBe(201);
    const m = await stack.call(LS, 'POST', '/manifests', { ...as(), body: { manifest_ref: `MF-${Date.now()}`, vehicle_id: v.json.id } });
    expect(m.status).toBe(201); made.manifests.push(m.json.id);
  });
  it('creates a trade declaration and transitions', async () => {
    const td = await stack.call(LS, 'POST', '/trade-declarations', { ...as(), body: { declaration_ref: `TD-${Date.now()}`, notes: 'test' } });
    expect(td.status).toBe(201);
    const t = await stack.call(LS, 'POST', `/trade-declarations/${td.json.id}/transition`, { ...as(), body: { status: 'CLEARED', reason: 'cleared' } });
    expect(t.status).toBe(201);
    const bad = await stack.call(LS, 'POST', `/trade-declarations/${td.json.id}/transition`, { ...as(), body: { status: 'HELD', reason: 'reopen' } });
    expect(bad.status).toBe(409); expect(bad.json.error).toBe('invalid_transition');
  });
  it('creates a return and transitions', async () => {
    const r = await stack.call(LS, 'POST', '/returns', { ...as(), body: { return_ref: `RT-${Date.now()}`, reason: 'damaged', refund_amount: '50.00' } });
    expect(r.status).toBe(201); made.returns.push(r.json.id);
    const t = await stack.call(LS, 'POST', `/returns/${r.json.id}/transition`, { ...as(), body: { status: 'APPROVED', reason: 'approved' } });
    expect(t.status).toBe(201);
    const bad = await stack.call(LS, 'POST', `/returns/${r.json.id}/transition`, { ...as(), body: { status: 'REQUESTED', reason: 'reopen' } });
    expect(bad.status).toBe(409); expect(bad.json.error).toBe('invalid_transition');
  });
  it('refuses without a session', async () => {
    const r = await stack.call(LS, 'GET', '/warehouses'); expect([401, 403]).toContain(r.status);
  });
});
