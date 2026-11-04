import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** Journals balance to the cent, amounts are exact decimals, and one organisation cannot post into another's ledger. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'ledger-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
});
const fx = new Fixtures(pool, stack);
const LEDGER = 'ledger-service';
let user: TestUser; let other: TestUser; let org: string; let otherOrg: string;
let cash: string; let customer: string; let foreign: string;

beforeAll(async () => {
  await stack.start();
  org = await fx.org('ledger');
  otherOrg = await fx.org('ledger-other');
  user = await fx.user('ledger', 'INNOVATOR_USER', org);
  other = await fx.user('ledger-other', 'INNOVATOR_USER', otherOrg);
  for (const u of [user, other]) await fx.login(u);
  cash = randomUUID(); customer = randomUUID(); foreign = randomUUID();
  const ins = (id: string, o: string, code: string, kind: string) =>
    pool.query(`INSERT INTO ledger_accounts (id, org_id, account_code, display_name, account_type_code, currency_code, balance_available) VALUES ($1,$2,$3,$4,$5,'NAD',0)`, [id, o, code, code, kind]);
  await ins(cash, org, '1000.CASH', 'ASSET');
  await ins(customer, org, '2000.CUSTOMER', 'LIABILITY');
  await ins(foreign, otherOrg, '1000.CASH', 'ASSET');
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const as = (u: TestUser, o: string) => ({ token: u.token, headers: { 'x-org-id': o } });
const post = (u: TestUser, o: string, postings: unknown[], key = randomUUID()) =>
  stack.call(LEDGER, 'POST', '/journals', { ...as(u, o), body: { idempotency_key: key, postings } });

describe('ledger journals', () => {
  it('posts a balanced journal and keeps the balance exact to the cent', async () => {
    for (const amount of ['0.10', '0.20']) {
      const r = await post(user, org, [{ ledger_account_id: cash, direction: 'DEBIT', amount }, { ledger_account_id: customer, direction: 'CREDIT', amount }]);
      expect(r.status).toBe(201);
      expect(r.json).toMatchObject({ status: 'POSTED', debit: amount, credit: amount });
    }
    const bal = (await pool.query(`SELECT balance_available::text AS b FROM ledger_accounts WHERE id = $1`, [cash])).rows[0].b;
    expect(bal).toBe('0.30');
  });

  it('refuses an unbalanced journal', async () => {
    const r = await post(user, org, [{ ledger_account_id: cash, direction: 'DEBIT', amount: '10.00' }, { ledger_account_id: customer, direction: 'CREDIT', amount: '9.99' }]);
    expect(r.json.error).toBe('unbalanced_journal');
  });

  it('refuses an amount that is not an exact decimal', async () => {
    const r = await post(user, org, [{ ledger_account_id: cash, direction: 'DEBIT', amount: 0.1 + 0.2 }, { ledger_account_id: customer, direction: 'CREDIT', amount: 0.3 }]);
    expect(r.json.error).toBe('invalid_posting_amount');
  });

  it('refuses a posting into another organisation\'s account', async () => {
    const r = await post(user, org, [{ ledger_account_id: foreign, direction: 'DEBIT', amount: '5.00' }, { ledger_account_id: customer, direction: 'CREDIT', amount: '5.00' }]);
    expect(r.json.error).toBe('account_not_found');
    expect((await pool.query(`SELECT balance_available::text AS b FROM ledger_accounts WHERE id = $1`, [foreign])).rows[0].b).toBe('0.00');
  });

  it('replays the same idempotency key without posting twice', async () => {
    const key = randomUUID();
    const postings = [{ ledger_account_id: cash, direction: 'DEBIT', amount: '1.00' }, { ledger_account_id: customer, direction: 'CREDIT', amount: '1.00' }];
    const first = await post(user, org, postings, key);
    const second = await post(user, org, postings, key);
    expect(second.json.id).toBe(first.json.id);
    expect((await pool.query(`SELECT balance_available::text AS b FROM ledger_accounts WHERE id = $1`, [cash])).rows[0].b).toBe('1.30');
  });

  it('a signed-in user without a session is refused', async () => {
    const r = await stack.call(LEDGER, 'POST', '/journals', { headers: { 'x-org-id': org }, body: { idempotency_key: randomUUID(), postings: [] } });
    expect(r.status).toBe(401);
  });
});
