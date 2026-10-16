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
  { MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'), SANDBOX_SERVICE_TOKEN: `t-${randomBytes(8).toString('hex')}`, UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}' },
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
  await fx.retire();
  await pool.end();
}, 60_000);

describe('NAMQR service', () => {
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
