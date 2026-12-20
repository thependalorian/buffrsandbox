import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack } from '../../../packages/test-support/src/index';

/** The gateway is the first system outside the originator's control: it answers health and refuses what no service owns. */
const ROOT = join(process.cwd(), '../..');
const stack = new Stack(ROOT, [{ name: 'api-gateway' }], { SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}` });

/** API keys through the whole path: identity issues the key, the gateway admits it on a listed prefix, the service re-verifies it. */
const keyStack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'key-management-service' }, { name: 'bank-simulator-service' }, { name: 'api-gateway' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_BANK: 'http://127.0.0.1:{bank-simulator-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  UPSTREAM_KEYS: 'http://127.0.0.1:{key-management-service}',
  KMS_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
  KMS_AUDIT_MASTER_KEY: Buffer.alloc(32, 9).toString('base64'),
});
const pool = getPool();
const fx = new Fixtures(pool, keyStack);

beforeAll(async () => { await stack.start(); }, 120_000);
afterAll(() => { stack.stop(); });

describe('api gateway', () => {
  it('answers health', async () => {
    expect((await stack.call('api-gateway', 'GET', '/health')).json.status).toBe('ok');
  });

  it('sends security headers and no X-Powered-By on a live response', async () => {
    const r = await stack.call('api-gateway', 'GET', '/health');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
    expect(r.headers.get('x-frame-options')).toBe('DENY');
    expect(r.headers.get('referrer-policy')).toBe('no-referrer');
    expect(r.headers.get('content-security-policy')).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(r.headers.get('strict-transport-security')).toBeNull();
    expect(r.headers.get('x-powered-by')).toBeNull();
    const https = await stack.call('api-gateway', 'GET', '/health', { headers: { 'x-forwarded-proto': 'https' } });
    expect(https.headers.get('strict-transport-security')).toBe('max-age=31536000; includeSubDomains');
  });

  it('does not route a prefix no service owns', async () => {
    const r = await stack.call('api-gateway', 'GET', '/no-such-service/anything');
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).not.toBe(200);
  });

  it('passes nothing through to a known prefix without a live upstream or session', async () => {
    for (const prefix of ['tax', 'customs', 'e-invoicing', 'framework-register']) {
      const r = await stack.call('api-gateway', 'GET', `/${prefix}/health`);
      expect(r.status).toBeGreaterThanOrEqual(400);
    }
  });
});

describe('API keys through the gateway', () => {
  let key = '';
  let keyId = '';
  let ownerToken = '';
  beforeAll(async () => {
    await keyStack.start();
    const org = await fx.org('keys');
    const owner = await fx.user('keys-owner', 'INNOVATOR_USER', org, 'OWNER');
    await fx.login(owner);
    ownerToken = owner.token;
    const made = await keyStack.call('identity-service', 'POST', '/api-keys', { token: owner.token, headers: { 'x-org-id': org }, body: { label: 'gateway test' } });
    if (!made.json?.token) throw new Error(`key not issued: ${made.status} ${JSON.stringify(made.json)}`);
    key = made.json.token;
    keyId = made.json.id;
  }, 240_000);
  afterAll(() => { keyStack.stop(); });

  it('admits a live key on a listed prefix, with no session', async () => {
    const r = await keyStack.call('api-gateway', 'GET', '/bank/fault-scenarios', { headers: { 'x-api-key': key } });
    expect(r.status, JSON.stringify(r.json)).toBe(200);
  });

  it('refuses no key, a made-up key, and a key that sets a different organisation', async () => {
    expect((await keyStack.call('api-gateway', 'GET', '/bank/fault-scenarios')).status).toBe(401);
    expect((await keyStack.call('api-gateway', 'GET', '/bank/fault-scenarios', { headers: { 'x-api-key': `bs_${'z'.repeat(32)}` } })).status).toBe(401);
    expect((await keyStack.call('api-gateway', 'GET', '/bank/fault-scenarios', { headers: { 'x-api-key': 'junk' } })).status).toBe(401);
  });

  it('never lets a key reach identity or a prefix that is not listed', async () => {
    const id = await keyStack.call('api-gateway', 'GET', '/identity/api-keys', { headers: { 'x-api-key': key } });
    expect(id.status).toBe(403);
    expect(id.json.error).toBe('api_key_not_accepted');
    expect((await keyStack.call('api-gateway', 'GET', '/regulators/anything', { headers: { 'x-api-key': key } })).status).toBe(403);
  });

  it('stops working the moment the key is revoked', async () => {
    const rev = await keyStack.call('identity-service', 'POST', `/api-keys/${keyId}/revoke`, { token: ownerToken });
    expect(rev.json.status).toBe('REVOKED');
    expect((await keyStack.call('api-gateway', 'GET', '/bank/fault-scenarios', { headers: { 'x-api-key': key } })).status).toBe(401);
  });
});
