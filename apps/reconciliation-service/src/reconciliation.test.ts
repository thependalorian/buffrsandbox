import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/** A run opens, a break is raised against it, and the break moves only along the transitions the configuration allows. */
const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'reconciliation-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
});
const fx = new Fixtures(pool, stack);
const RS = 'reconciliation-service';
let user: TestUser; let other: TestUser; let org: string; let otherOrg: string;
let runId = ''; let breakId = '';

beforeAll(async () => {
  await stack.start();
  org = await fx.org('recon'); otherOrg = await fx.org('recon-other');
  user = await fx.user('officer', 'INNOVATOR_USER', org); other = await fx.user('other', 'INNOVATOR_USER', otherOrg);
  await fx.login(user); await fx.login(other);
}, 300_000);
afterAll(async () => { stack.stop(); await fx.retire(); await pool.end(); }, 60_000);

const call = (u: TestUser, o: string, method: string, path: string, body?: unknown) => stack.call(RS, method, path, { token: u.token, headers: { 'x-org-id': o }, body });

describe('reconciliation', () => {
  it('opens a run with a log row and refuses one without a period', async () => {
    expect((await call(user, org, 'POST', '/runs', { counterparty_code: 'BON' })).json.error).toBe('counterparty_and_period_required');
    const r = await call(user, org, 'POST', '/runs', { counterparty_code: 'BON', period_start: '2030-01-01', period_end: '2030-01-31' });
    expect(r.json.status).toBe('OPEN');
    runId = r.json.id;
    expect((await pool.query(`SELECT new_status FROM reconciliation_run_status_log WHERE run_id = $1`, [runId])).rows).toEqual([{ new_status: 'OPEN' }]);
  });

  it('raises a break against the run, and refuses a run that is not this organisation\'s', async () => {
    expect((await call(other, otherOrg, 'POST', '/breaks', { run_id: runId, break_type_code: 'AMOUNT' })).json.error).toBe('run_not_found');
    const b = await call(user, org, 'POST', '/breaks', { run_id: runId, break_type_code: 'AMOUNT', amount: 12.5, internal_ref: 'int-1', external_ref: 'ext-1' });
    expect(b.json.status).toBe('OPEN');
    breakId = b.json.id;
    expect((await call(user, org, 'GET', `/breaks?run_id=${runId}`)).json.breaks).toHaveLength(1);
    expect((await call(other, otherOrg, 'GET', '/breaks')).json.breaks).toHaveLength(0);
  });

  it('moves a break only along allowed transitions, with a reason, and logs each move', async () => {
    expect((await call(user, org, 'POST', `/breaks/${breakId}/status`, { status: 'RESOLVED', reason: '' })).json.error).toBe('status_and_reason_required');
    expect((await call(user, org, 'POST', `/breaks/${breakId}/status`, { status: 'ESCALATED', reason: 'needs a second look' })).json).toMatchObject({ status: 'ESCALATED' });
    expect((await call(user, org, 'POST', `/breaks/${breakId}/status`, { status: 'AUTO_RESOLVED', reason: 'x' })).json.error).toBe('invalid_transition');
    expect((await call(user, org, 'POST', `/breaks/${breakId}/status`, { status: 'RESOLVED', reason: 'reversal posted' })).json.status).toBe('RESOLVED');
    expect((await call(user, org, 'POST', `/breaks/${breakId}/status`, { status: 'OPEN', reason: 'reopen' })).json.error).toBe('invalid_transition');
    expect((await pool.query(`SELECT new_status FROM reconciliation_break_status_log WHERE break_id = $1 ORDER BY changed_at`, [breakId])).rows.map((r) => r.new_status)).toEqual(['OPEN', 'ESCALATED', 'RESOLVED']);
  });
});
