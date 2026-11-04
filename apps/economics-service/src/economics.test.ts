import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'economics-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}', UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}' },
);
const fx = new Fixtures(pool, stack);
const EC = 'economics-service';
let org: string;
let user: TestUser;
const as = () => ({ token: user.token, headers: { 'x-org-id': org } });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('econ');
  user = await fx.user('econ-user', 'INNOVATOR_USER', org, 'OWNER');
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

describe('NAMFISA levies', () => {
  it('lists the levies and the interest policy from configuration', async () => {
    const r = (await stack.call(EC, 'GET', '/levies', as())).json;
    expect(r.levies.find((l: { code: string }) => l.code === 'MICROLENDER')).toMatchObject({ rate_percent: '1.03' });
    expect(r.levies).toHaveLength(18);
    expect(r.policy).toMatchObject({ PROVISIONAL_DUE_DAY_OF_MONTH: 25, OVERDUE_INTEREST_PERCENT_PER_YEAR: 20, PROVISIONAL_SUFFICIENCY_PERCENT: 90 });
  });

  it('calculates a microlender levy with due dates, references and shortfall interest', async () => {
    const r = (await stack.call(EC, 'POST', '/levy-calculations', { ...as(), body: { levy_code: 'MICROLENDER', financial_year_start: '2026-01-01', financial_year: '2026', licence_number: 'ML-0042', first_half_base: '400000', year_base: '1000000', audited_base: '1100000', first_paid: '4120.00', second_paid: '6180.00', final_paid_date: '2027-07-25' } })).json;
    expect(r.payments).toMatchObject({ first_provisional: '4120.00', total_levy: '11330.00', final_payment: '1030.00' });
    expect(r.due_dates).toEqual({ first: '2026-07-25', second: '2027-01-25', final: '2027-12-31' });
    expect(r.references.final).toBe('ML-0042-2026-F');
    expect(r.shortfall_interest.shortfall).toBe('0.00');
    expect((await stack.call(EC, 'POST', '/levy-calculations', { ...as(), body: { levy_code: 'NOPE' } })).json.error).toBe('unknown_levy_code');
    expect((await stack.call(EC, 'POST', '/levy-calculations', { ...as(), body: { levy_code: 'STOCK_EXCHANGE' } })).json.payments.total_levy).toBe('850000');
  });
});

describe('Payment System Notice No. 2', () => {
  it('checks wallet volumes against the configured limits and refuses an unknown tier', async () => {
    const ok = (await stack.call(EC, 'POST', '/wallet-limit-checks', { ...as(), body: { tier_code: 'INDIVIDUAL_FULL_KYC', daily_volume: 20000, monthly_volume: 50000, balance: 50000 } })).json;
    expect(ok.conformant).toBe(true);
    const bad = (await stack.call(EC, 'POST', '/wallet-limit-checks', { ...as(), body: { tier_code: 'INDIVIDUAL_LITE_KYC', daily_volume: 12000, wallet_id: 'w1' } })).json;
    expect(bad.conformant).toBe(false);
    expect(bad.findings[0]).toMatchObject({ limit: 'DAILY_TRANSACTION', cap: 10000 });
    expect(bad.alert_id).toBeTruthy();
    expect((await stack.call(EC, 'POST', '/wallet-limit-checks', { ...as(), body: { tier_code: 'TIER_1' } })).json.error).toBe('unknown_tier_code');
  });

  it('takes the required capital from the notice for a category', async () => {
    const r = (await stack.call(EC, 'POST', '/capital-snapshots', { ...as(), body: { psp_category: 'THIRD_PARTY_PAYMENT_PROVIDER', capital_held: 900000 } })).json;
    expect(r.within_threshold).toBe(false);
    expect(r.ratio).toBeCloseTo(0.9, 5);
    expect((await stack.call(EC, 'POST', '/capital-snapshots', { ...as(), body: { psp_category: 'NOPE', capital_held: 1 } })).json.error).toBe('unknown_psp_category');
  });
});

