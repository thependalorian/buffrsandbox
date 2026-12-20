import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * Sign-in throttling against the real identity service (standard AB-1, PW-3). The limit is lowered to 3 so the run is short.
 * A typed account name is throttled whether or not the account exists, and a success clears the count.
 */
const ROOT = join(process.cwd(), '../..');
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  LOGIN_FAILURE_LIMIT: '3',
  LOGIN_FAILURE_WINDOW_SECONDS: '600',
});
const pool = getPool();
const fx = new Fixtures(pool, stack);
let a: TestUser;
let b: TestUser;
let c: TestUser;

const login = (email: string, password: string) =>
  stack.call('identity-service', 'POST', '/sessions', { body: { email, password } });

beforeAll(async () => {
  await stack.start();
  const org = await fx.org('throttle');
  a = await fx.user('a', 'INNOVATOR_USER', org);
  b = await fx.user('b', 'INNOVATOR_USER', org);
  c = await fx.user('c', 'INNOVATOR_USER', org);
}, 240_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
}, 60_000);

describe('sign-in throttling', () => {
  it('refuses with 429 after the limit, even for the right password, and clears for others', async () => {
    for (let i = 0; i < 3; i++) expect((await login(a.email, 'wrong-password-1')).status).toBe(401);
    const blocked = await login(a.email, 'wrong-password-1');
    expect(blocked.status).toBe(429);
    expect(blocked.json.error).toBe('too_many_attempts');
    expect(blocked.json.retry_after_seconds).toBeGreaterThan(0);
    expect((await login(a.email, a.password)).status).toBe(429);
    expect((await login(b.email, b.password)).status).toBe(201);
  }, 60_000);

  it('answers an unknown account the same way as a real one', async () => {
    const ghost = `nobody-${randomBytes(4).toString('hex')}@test.invalid`;
    for (let i = 0; i < 3; i++) expect((await login(ghost, 'wrong-password-1')).status).toBe(401);
    const blocked = await login(ghost, 'wrong-password-1');
    expect(blocked.status).toBe(429);
    expect(Object.keys(blocked.json).sort()).toEqual(['error', 'retry_after_seconds']);
  }, 60_000);

  it('counts only failures in a row: a success resets the count', async () => {
    for (let i = 0; i < 2; i++) expect((await login(c.email, 'wrong-password-1')).status).toBe(401);
    expect((await login(c.email, c.password)).status).toBe(201);
    for (let i = 0; i < 2; i++) expect((await login(c.email, 'wrong-password-1')).status).toBe(401);
    expect((await login(c.email, c.password)).status).toBe(201);
  }, 60_000);
});
