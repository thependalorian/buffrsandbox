import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** Wallet and trust float arithmetic is exact to the cent, and the float reconciliation matches liabilities to the trust balance. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'emoney-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const EMONEY = 'emoney-service';
let user: TestUser; let org: string; let trust: string; let wallet: string; let second: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('emoney');
  user = await fx.user('emoney', 'INNOVATOR_USER', org);
  await fx.login(user);
  trust = randomUUID(); wallet = randomUUID(); second = randomUUID();
  await pool.query(`INSERT INTO emoney_trust_accounts (id, org_id, account_code, display_name, trust_kind_code, currency_code, balance) VALUES ($1,$2,'T-1','Trust','SAFEGUARDED','NAD',0)`, [trust, org]);
  for (const [id, ref] of [[wallet, 'c1'], [second, 'c2']]) {
    await pool.query(`INSERT INTO emoney_wallets (id, org_id, trust_account_id, customer_ref, tier_code, status, currency_code, balance) VALUES ($1,$2,$3,$4,'TIER_1','ACTIVE','NAD',0)`, [id, org, trust, ref]);
  }
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const as = () => ({ token: user.token, headers: { 'x-org-id': org } });
const move = (id: string, body: Record<string, unknown>) => stack.call(EMONEY, 'POST', `/wallets/${id}/movements`, { ...as(), body: { idempotency_key: randomUUID(), ...body } });
const text = async (sql: string, id: string) => (await pool.query(sql, [id])).rows[0].v as string;

describe('e-money wallets', () => {
  it('issues 0.10 then 0.20 and the balance is exactly 0.30 in the wallet and the trust float', async () => {
    expect((await move(wallet, { kind_code: 'ISSUE', amount: '0.10' })).json.balance_after).toBe('0.10');
    expect((await move(wallet, { kind_code: 'ISSUE', amount: '0.20' })).json.balance_after).toBe('0.30');
    expect(await text(`SELECT balance::text AS v FROM emoney_wallets WHERE id = $1`, wallet)).toBe('0.30');
    expect(await text(`SELECT balance::text AS v FROM emoney_trust_accounts WHERE id = $1`, trust)).toBe('0.30');
  });

  it('refuses an amount that is not an exact decimal', async () => {
    const r = await move(wallet, { kind_code: 'ISSUE', amount: 0.1 + 0.2 });
    expect(r.json.error).toBe('idempotency_key_and_positive_amount_required');
  });

  it('refuses a redemption above the balance', async () => {
    expect((await move(wallet, { kind_code: 'REDEEM', amount: '0.31' })).json.error).toBe('insufficient_wallet_balance');
  });

  it('transfers between wallets on the same trust account without moving the float', async () => {
    const r = await move(wallet, { kind_code: 'TRANSFER', amount: '0.05', counterpart_wallet_id: second });
    expect(r.json.balance_after).toBe('0.25');
    expect(await text(`SELECT balance::text AS v FROM emoney_wallets WHERE id = $1`, second)).toBe('0.05');
    expect(await text(`SELECT balance::text AS v FROM emoney_trust_accounts WHERE id = $1`, trust)).toBe('0.30');
  });

  it('replays the same idempotency key without moving money twice', async () => {
    const key = randomUUID();
    const a = await move(wallet, { kind_code: 'ISSUE', amount: '1.00', idempotency_key: key });
    const b = await move(wallet, { kind_code: 'ISSUE', amount: '1.00', idempotency_key: key });
    expect(b.json.idempotent).toBe(true);
    expect(b.json.id).toBe(a.json.id);
    expect(await text(`SELECT balance::text AS v FROM emoney_wallets WHERE id = $1`, wallet)).toBe('1.25');
  });

  it('the float reconciliation matches liabilities to the trust balance', async () => {
    const r = await stack.call(EMONEY, 'POST', '/float-reconciliations', { ...as(), body: { trust_account_id: trust } });
    expect(r.json).toMatchObject({ status: 'MATCHED', liabilities_total: '1.30', safeguarded_total: '1.30', variance: '0.00' });
  });
});
