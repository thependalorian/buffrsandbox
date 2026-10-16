import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'financial-intelligence-service' }],
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const FI = 'financial-intelligence-service';
let operator: TestUser;
const as = () => ({ token: operator.token, headers: { 'x-org-id': PLATFORM_OPERATOR_ORG_ID } });
const made: string[] = [];

beforeAll(async () => {
  await stack.start();
  operator = await fx.user('fia-operator', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID, 'OWNER');
  await fx.login(operator);
  await fx.enrolAndVerify(operator);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE fi_str_reports SET deleted_at = now() WHERE id = ANY($1::uuid[])`, [made]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('Financial Intelligence Act obligations', () => {
  it('lists the configured obligations with their sources', async () => {
    const r = (await stack.call(FI, 'GET', '/fia-obligations', as())).json;
    const by = Object.fromEntries(r.obligations.map((o: { code: string; value: number }) => [o.code, o]));
    expect(by.STR_REPORT_WORKING_DAYS.value).toBe(15);
    expect(by.CASH_THRESHOLD_NAD.value).toBe(99999.99);
    expect(String(by.RECORD_RETENTION_YEARS.source)).toContain('section 27');
  });

  it('sets the reporting clock when a suspicious transaction report is drafted', async () => {
    const ground = (await pool.query(`SELECT code FROM type_definition WHERE domain = 'fi_str_ground' AND active = true LIMIT 1`)).rows[0].code;
    const r = await stack.call(FI, 'POST', '/str-reports', { ...as(), body: { subject_ref: 'acct-1', ground_codes: [ground], suspicion_arose_at: '2026-10-16T08:00:00Z' } });
    expect(r.status).toBe(201);
    made.push(r.json.id);
    expect(r.json.due_by).toBe('2026-11-06');
    const row = (await pool.query(`SELECT suspicion_arose_at, due_by::text FROM fi_str_reports WHERE id = $1`, [r.json.id])).rows[0];
    expect(row.due_by).toBe('2026-11-06');
    const future = await stack.call(FI, 'POST', '/str-reports', { ...as(), body: { subject_ref: 'acct-1', ground_codes: [ground], suspicion_arose_at: '2099-01-01T00:00:00Z' } });
    expect(future.status).toBe(400);
  });

  it('decides whether a cash or transfer report is due, by when, and flags structuring', async () => {
    const cash = (await stack.call(FI, 'POST', '/obligation-checks', { ...as(), body: { kind: 'CASH', amount_nad: 100000, occurred_at: '2026-10-16T09:00:00Z' } })).json;
    expect(cash).toMatchObject({ report_required: true, report_due_by: '2026-10-23' });
    const small = (await stack.call(FI, 'POST', '/obligation-checks', { ...as(), body: { kind: 'CASH', amount_nad: 60000, occurred_at: '2026-10-16T09:00:00Z', recent_cash: [{ at: '2026-10-16T01:00:00Z', amount: 50000, account: 'A' }] } })).json;
    expect(small.report_required).toBe(false);
    expect(small.structuring_review.consider_reporting).toBe(true);
    const eft = (await stack.call(FI, 'POST', '/obligation-checks', { ...as(), body: { kind: 'EFT', amount_nad: 5, cross_border: true, occurred_at: '2026-10-16T09:00:00Z', record_end_date: '2026-10-16' } })).json;
    expect(eft).toMatchObject({ report_required: true, report_due_by: '2026-10-23', retain_until: '2031-10-16' });
    expect((await stack.call(FI, 'POST', '/obligation-checks', { ...as(), body: { kind: 'WIRE' } })).status).toBe(400);
  });
});
