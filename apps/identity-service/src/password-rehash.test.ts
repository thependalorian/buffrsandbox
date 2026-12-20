import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * Argon2id rehash on sign-in (standard PW-1) against the real identity service. The fixture users carry the earlier scrypt hash,
 * so the first correct sign-in must rewrite it and a wrong password must leave it alone. Registration is limited per source address.
 */
const ROOT = join(process.cwd(), '../..');
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  REGISTRATION_LIMIT: '3',
  REGISTRATION_WINDOW_SECONDS: '600',
});
const pool = getPool();
const fx = new Fixtures(pool, stack);
let u: TestUser;
let wrongOnly: TestUser;
const createdEmails: string[] = [];

const login = (email: string, password: string) => stack.call('identity-service', 'POST', '/sessions', { body: { email, password } });
const storedHash = async (email: string): Promise<string> => (await pool.query(`SELECT password_hash FROM users WHERE email = $1`, [email])).rows[0].password_hash;

beforeAll(async () => {
  await stack.start();
  const org = await fx.org('rehash');
  u = await fx.user('rehash', 'INNOVATOR_USER', org);
  wrongOnly = await fx.user('rehash-wrong', 'INNOVATOR_USER', org);
}, 240_000);

afterAll(async () => {
  stack.stop();
  if (createdEmails.length) await pool.query(`UPDATE users SET deleted_at = now() WHERE email = ANY($1)`, [createdEmails]);
  await fx.retire();
}, 60_000);

describe('password rehash and registration', () => {
  it('rewrites a scrypt hash as Argon2id after a correct sign-in, and the new hash still signs in', async () => {
    expect(await storedHash(u.email)).toMatch(/^[0-9a-f]+:[0-9a-f]+$/);
    expect((await login(u.email, u.password)).status).toBe(201);
    expect(await storedHash(u.email)).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
    expect((await login(u.email, u.password)).status).toBe(201);
    expect((await login(u.email, 'not the password at all')).status).toBe(401);
  }, 90_000);

  it('leaves the old hash untouched when the password is wrong', async () => {
    const before = await storedHash(wrongOnly.email);
    expect((await login(wrongOnly.email, 'not the password at all')).status).toBe(401);
    expect(await storedHash(wrongOnly.email)).toBe(before);
  }, 60_000);

  it('hashes a newly registered account as Argon2id', async () => {
    const email = `rehash-new-${randomBytes(4).toString('hex')}@test.invalid`;
    createdEmails.push(email);
    const r = await stack.call('identity-service', 'POST', '/users', { body: { email, display_name: 'Rehash new', password: 'a long enough password' }, headers: { 'x-forwarded-for': '203.0.113.7' } });
    expect(r.status).toBe(201);
    expect(await storedHash(email)).toMatch(/^\$argon2id\$/);
    expect((await login(email, 'a long enough password')).status).toBe(201);
  }, 90_000);

  it('refuses registrations from one source address after the limit, but not another address', async () => {
    const mk = (n: number, ip: string) => {
      const email = `rehash-flood-${randomBytes(4).toString('hex')}-${n}@test.invalid`;
      createdEmails.push(email);
      return stack.call('identity-service', 'POST', '/users', { body: { email, display_name: 'Flood', password: 'a long enough password' }, headers: { 'x-forwarded-for': ip } });
    };
    for (let i = 0; i < 3; i++) expect((await mk(i, '198.51.100.9')).status).toBe(201);
    const blocked = await mk(4, '198.51.100.9');
    expect(blocked.status).toBe(429);
    expect(blocked.json.error).toBe('too_many_attempts');
    expect((await mk(5, '198.51.100.10')).status).toBe(201);
  }, 120_000);
});
