import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * The capability register against the real regulator-workflow, identity and audit services, header trust off. A signed-in innovator reads it:
 * the register is how the console tells a person which modules are stand-ins, fixed examples, planned or absent.
 */
const ROOT = join(process.cwd(), '../..');
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'regulator-workflow-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}', // the tenant middleware verifies the session with identity-service
});
const pool = getPool();
const fx = new Fixtures(pool, stack);
let innovator: TestUser;
let org: string;
const asUser = () => ({ token: innovator.token, headers: { 'x-org-id': org } });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('capreg');
  innovator = await fx.user('capreg', 'INNOVATOR_USER', org);
  await fx.login(innovator);
}, 240_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
}, 60_000);

describe('capability register', () => {
  it('refuses a request with no session', async () => {
    expect((await stack.call('regulator-workflow-service', 'GET', '/capability-register')).status).toBe(401);
  }, 60_000);

  it('lists each entry with its class, what it is and which service owns it', async () => {
    const r = await stack.call('regulator-workflow-service', 'GET', '/capability-register', asUser());
    expect(r.status).toBe(200);
    const byCode = new Map<string, { class_code: string; class_label: string; owning_service: string; capability_sentence: string }>(r.json.capabilities.map((c: { code: string }) => [c.code, c]));
    expect(byCode.get('DLT_SANDBOX')).toMatchObject({ class_code: 'SIMULATED_SERVICE', class_label: 'Simulated service', owning_service: 'distributed-ledger-sandbox-service' });
    expect(byCode.get('ML_NOTEBOOK')?.class_code).toBe('FIXED_DEMONSTRATION');
    expect(byCode.get('PARTNER_AND_LIVE_CONNECTIONS')?.class_code).toBe('NOT_IMPLEMENTED');
    expect(byCode.get('WORKSPACE_NETWORK_ISOLATION')?.class_code).toBe('PLANNED');
    for (const c of byCode.values()) expect(c.capability_sentence.length).toBeGreaterThan(20);
  }, 60_000);

  it('orders entries by class and every entry has a class the configuration defines and a status log row', async () => {
    const r = await stack.call('regulator-workflow-service', 'GET', '/capability-register', asUser());
    const classes = (await pool.query(`SELECT code FROM type_definition WHERE domain = 'capability_class' ORDER BY sort_order`)).rows.map((x) => x.code);
    const order = r.json.capabilities.map((c: { class_code: string }) => classes.indexOf(c.class_code));
    expect(order.every((i: number) => i >= 0)).toBe(true);
    expect([...order].sort((a: number, b: number) => a - b)).toEqual(order);
    const unlogged = await pool.query(
      `SELECT e.code FROM capability_register_entries e WHERE e.deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM capability_register_entry_status_log l WHERE l.capability_register_entry_id = e.id)`,
    );
    expect(unlogged.rows).toEqual([]);
  }, 60_000);
});
