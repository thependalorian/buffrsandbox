import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const stack = new Stack(
  ROOT,
  [{ name: 'identity-service' }, { name: 'qr-service' }],
  { METRICS_TOKEN: 'metrics-token-for-tests-0123456789', MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
);
const fx = new Fixtures(pool, stack);
const QR = 'qr-service';
let org: string;
let user: TestUser;
const as = () => ({ token: user.token, headers: { 'x-org-id': org } });
const gen = (body: object) => stack.call(QR, 'POST', '/payloads', { ...as(), body });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('qr');
  user = await fx.user('qr-user', 'INNOVATOR_USER', org, 'OWNER');
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE namqr_payloads SET deleted_at = now() WHERE org_id = $1`, [org]);
  await pool.query(`UPDATE namqr_verified_address_entries SET deleted_at = now() WHERE org_id = $1`, [org]);
  await pool.query(`UPDATE idempotency_records SET deleted_at = now() WHERE org_id = $1`, [org]);
  await fx.retire();
  await pool.end();
}, 60_000);

describe('NAMQR service', () => {
  it('answers readiness without a session, echoes a well-formed request id and replaces a malformed one', async () => {
    const ready = await stack.call(QR, 'GET', '/ready', {});
    expect(ready.status).toBe(200);
    expect(ready.json.status).toBe('ready');
    const echoed = await stack.call(QR, 'GET', '/health', { headers: { 'x-request-id': 'trace-abc12345' } });
    expect(echoed.headers.get('x-request-id')).toBe('trace-abc12345');
    const replaced = await stack.call(QR, 'GET', '/health', { headers: { 'x-request-id': 'x' } });
    expect(replaced.headers.get('x-request-id')).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('serves metrics only to the scraper token and counts requests by route and status class', async () => {
    await stack.call(QR, 'GET', '/health', {});
    expect((await stack.call(QR, 'GET', '/metrics', {})).status).toBe(404);
    expect((await stack.call(QR, 'GET', '/metrics', { headers: { authorization: 'Bearer wrong' } })).status).toBe(404);
    const ok = await stack.call(QR, 'GET', '/metrics', { headers: { authorization: 'Bearer metrics-token-for-tests-0123456789' } });
    expect(ok.status).toBe(200);
    expect(ok.json).toContain('http_requests_total{service="qr-service"');
    expect(ok.json).toContain('http_request_duration_ms_bucket');
    expect(ok.json).toContain('db_pool_connections');
  });

  it('runs a POST once per Idempotency-Key: a retry replays the first answer, a changed body is refused, no key means a new run', async () => {
    const withKey = (key: string, body: object) => stack.call(QR, 'POST', '/payloads', { token: user.token, headers: { 'x-org-id': org, 'idempotency-key': key }, body });
    const key = `key-${fx.runId}-a`;
    const first = await withKey(key, { amount: '3.00' });
    expect(first.status).toBe(201);
    const retry = await withKey(key, { amount: '3.00' });
    expect(retry.status).toBe(201);
    expect(retry.json).toEqual(first.json);
    expect(retry.headers.get('idempotent-replay')).toBe('true');
    const changed = await withKey(key, { amount: '4.00' });
    expect(changed.status).toBe(422);
    expect(changed.json.error).toBe('idempotency_key_reused');
    expect((await withKey('short', { amount: '3.00' })).status).toBe(400);
    const a = await gen({ amount: '3.00' });
    const b = await gen({ amount: '3.00' });
    expect(a.json.id).not.toBe(b.json.id);
    const [x, y] = await Promise.all([withKey(`key-${fx.runId}-b`, { amount: '5.00' }), withKey(`key-${fx.runId}-b`, { amount: '5.00' })]);
    expect([x.status, y.status].every((c) => c === 201 || c === 409)).toBe(true);
    expect([x.status, y.status]).toContain(201);
    const stored = await pool.query(`SELECT count(*)::int AS n FROM idempotency_records WHERE org_id = $1 AND idempotency_key = $2`, [org, `key-${fx.runId}-b`]);
    expect(stored.rows[0].n).toBe(1);
  });

  it('generates a signed dynamic code that passes the trust check, and fails once tampered', async () => {
    const g = await gen({ amount: '25.00', signed: true, payee_name: 'Test Shop' });
    expect(g.status).toBe(201);
    expect(g.json.tlv_payload).toMatch(/66\d{2}/);
    const ok = await stack.call(QR, 'POST', '/trust-checks', { ...as(), body: { tlv_payload: g.json.tlv_payload, merchant_ref: 'm1' } });
    expect(ok.json.status).toBe('PASSED');
    expect(ok.json.checks.find((c: { code: string }) => c.code === 'NAMQR_TAGS').passed).toBe(true);
    const tampered = g.json.tlv_payload.replace('25.00', '99.00');
    const bad = await stack.call(QR, 'POST', '/trust-checks', { ...as(), body: { tlv_payload: tampered, merchant_ref: 'm1' } });
    expect(bad.json.status).toBe('FAILED');
  });

  it('validates a scanned code against the Token Vault and refuses an altered one', async () => {
    const g = await gen({ amount: '12.00' });
    expect((await stack.call(QR, 'POST', '/vault/validations', { ...as(), body: { tlv_payload: g.json.tlv_payload } })).json).toMatchObject({ valid: true });
    const altered = g.json.tlv_payload.replace('12.00', '13.00');
    const r = (await stack.call(QR, 'POST', '/vault/validations', { ...as(), body: { tlv_payload: altered } })).json;
    expect(r.valid).toBe(false);
    expect(r.reasons).toContain('TAG_54_DIFFERS');
  });

  it('generates payer presented, IPP and mandate codes, and rejects a nonconformant request', async () => {
    expect((await gen({ presentment: 'PAYER', amount: '5.00' })).json.tlv_payload).toMatch(/^000201010214/);
    expect((await gen({ ipp_alias: 'shop@bankwhk', org_ref: '159991', amount: '5.00', transaction_ref: 'T1' })).json.tlv_payload).toContain('shop@bankwhk');
    const m = await gen({ ipp_alias: 'gym@bankwhk', signed: true, mandate: { start: '01112026', end: '31102027', recurrence: 'MONTHLY' } });
    expect(m.status).toBe(201);
    const bad = await gen({ amount: '98,73' });
    expect(bad.status).toBe(400);
    expect(JSON.stringify(bad.json)).toContain('AMOUNT');
  });

  it('verifies a signed code against a registered key and refuses it once revoked', async () => {
    const own = generateKeyPairSync('ec', { namedCurve: 'P-256' });
    const pem = own.publicKey.export({ type: 'spki', format: 'pem' }).toString();
    const reg = await stack.call(QR, 'POST', '/verified-address-entries', { ...as(), body: { psp_org_ref: '159991', address_alias: 'keyed@bankwhk', public_key_pem: pem } });
    expect(reg.status).toBe(201);
    expect((await stack.call(QR, 'POST', '/verified-address-entries', { ...as(), body: { psp_org_ref: '159991', address_alias: 'keyed@bankwhk', public_key_pem: pem } })).status).toBe(400);
    // The sandbox signs with its own key, which is not the registered one: a code naming this alias must fail verification.
    const g = await gen({ ipp_alias: 'keyed@bankwhk', org_ref: '159991', amount: '1.00', signed: true });
    const check = await stack.call(QR, 'POST', '/trust-checks', { ...as(), body: { tlv_payload: g.json.tlv_payload, merchant_ref: 'm' } });
    expect(check.json.checks.find((c: { code: string }) => c.code === 'SIGNATURE')).toMatchObject({ passed: false, detail: 'qr_is_tampered_or_corrupt' });
    const notEc = await stack.call(QR, 'POST', '/verified-address-entries', { ...as(), body: { psp_org_ref: '159991', address_alias: 'x@bankwhk', public_key_pem: 'nope' } });
    expect(notEc.status).toBe(400);
    const list = (await stack.call(QR, 'GET', '/verified-address-entries?alias=keyed@bankwhk', as())).json.entries;
    expect(list).toHaveLength(1);
    expect((await stack.call(QR, 'POST', `/verified-address-entries/${list[0].id}/revoke`, { ...as(), body: { reason: 'rotated' } })).json.status).toBe('REVOKED');
    expect((await stack.call(QR, 'GET', '/verified-address-entries?alias=keyed@bankwhk', as())).json.entries[0].status).toBe('REVOKED');
  });
});
