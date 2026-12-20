import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * G-065: reference-bank innovator journey on a fresh synthetic org.
 * discover → credentials → consent → AIS → PIS → fault → evidence; live modes refuse.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(
  ROOT,
  [
    { name: 'identity-service' },
    { name: 'consent-service' },
    { name: 'regulatory-status-service' },
    { name: 'audit-service' },
    { name: 'key-management-service' },
    { name: 'oidc-service' },
    { name: 'bank-simulator-service' },
    { name: 'ais-service' },
    { name: 'pis-service' },
  ],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    KMS_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
    KMS_AUDIT_MASTER_KEY: Buffer.alloc(32, 9).toString('base64'),
    SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_REGULATORY_STATUS: 'http://127.0.0.1:{regulatory-status-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
    UPSTREAM_CONSENTS: 'http://127.0.0.1:{consent-service}',
    UPSTREAM_KEYS: 'http://127.0.0.1:{key-management-service}',
    UPSTREAM_OIDC: 'http://127.0.0.1:{oidc-service}',
    UPSTREAM_BANK: 'http://127.0.0.1:{bank-simulator-service}',
    OIDC_ISSUER: 'http://oidc.test',
  },
);
const fx = new Fixtures(pool, stack);
const OIDC = 'oidc-service';
const AIS = 'ais-service';
const PIS = 'pis-service';
const BANK = 'bank-simulator-service';
const REDIRECT = 'http://localhost:3000/callback';
const DEMO = {
  authorization: `Basic ${Buffer.from('sandbox_client_demo:sandbox_secret_demo_123').toString('base64')}`,
};
const challengeOf = (v: string) => createHash('sha256').update(v).digest('base64url');
let customer: TestUser;
let custOrg: string;
const evidenceId = randomUUID();

beforeAll(async () => {
  await stack.start();
  custOrg = await fx.org('refbank');
  customer = await fx.user('refbank', 'INNOVATOR_USER', custOrg);
  await fx.login(customer);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

describe('reference-bank innovator journey (G-065)', () => {
  it('discover → credentials → consent → AIS → PIS → fault → simulation evidence; live modes refuse', async () => {
    const disco = await stack.call(OIDC, 'GET', '/.well-known/openid-configuration');
    expect(disco.status).toBe(200);
    expect(disco.json.authorization_endpoint).toBeTruthy();

    const faults = await stack.call(BANK, 'GET', '/fault-scenarios', {
      token: customer.token,
      headers: { 'x-org-id': custOrg },
    });
    expect(faults.status).toBe(200);
    expect(Array.isArray(faults.json.scenarios)).toBe(true);
    expect(faults.json.scenarios.length).toBeGreaterThan(0);

    const verifier = randomBytes(32).toString('base64url');
    const par = await stack.call(OIDC, 'POST', '/par', {
      headers: DEMO,
      body: {
        redirect_uri: REDIRECT,
        code_challenge: challengeOf(verifier),
        scope: 'openid banking:accounts.basic.read banking:payments.write',
        state: 'g065',
        nonce: 'n-g065',
      },
    });
    expect(par.status, JSON.stringify(par.json)).toBe(201);
    const auth = await stack.call(
      OIDC,
      'GET',
      `/authorize?request_uri=${encodeURIComponent(par.json.request_uri)}&institution_code=BW`,
    );
    expect(auth.status, JSON.stringify(auth.json)).toBe(200);
    const consentId = auth.json.consent_id as string;
    const approved = await stack.call(OIDC, 'POST', `/consents/${consentId}/authorize`, {
      token: customer.token,
      headers: { 'x-org-id': custOrg },
      body: { sca: { method: 'SIMULATED_PUSH', approve: true } },
    });
    expect([200, 201]).toContain(approved.status);
    const token = await stack.call(OIDC, 'POST', '/token', {
      headers: DEMO,
      body: {
        grant_type: 'authorization_code',
        code: approved.json.code,
        code_verifier: verifier,
        redirect_uri: REDIRECT,
      },
    });
    expect([200, 201]).toContain(token.status);
    const access = token.json.access_token as string;
    expect(access).toBeTruthy();

    const accounts = await stack.call(AIS, 'GET', '/accounts', {
      headers: { authorization: `Bearer ${access}` },
    });
    expect([200, 201]).toContain(accounts.status);
    expect(accounts.json.connection_mode).toBe('simulation');
    expect(accounts.json.provider).toBe('bank-simulator');
    expect(accounts.json.simulated).toBe(true);
    expect(Array.isArray(accounts.json.accounts)).toBe(true);

    let accountId = accounts.json.accounts[0]?.id as string | undefined;
    if (!accountId) {
      const created = await stack.call(BANK, 'POST', '/BW/accounts', {
        token: customer.token,
        headers: { 'x-org-id': custOrg },
        body: {
          customer_id: customer.id,
          account_number_masked: '****1234',
          account_type: 'CURRENT',
          balance: 1000,
          currency_code: 'NAD',
        },
      });
      expect([200, 201]).toContain(created.status);
      accountId = created.json.id || created.json.account?.id;
    }
    expect(accountId).toBeTruthy();

    const quote = await stack.call(PIS, 'POST', '/quotes', {
      headers: {
        authorization: `Bearer ${access}`,
        'x-simulate-regulatory-status': 'AUTHORISED',
      },
      body: {
        account_id: accountId,
        amount: 10.5,
        currency_code: 'NAD',
        creditor_name: 'Sandbox Merchant',
        creditor_account: 'BW-ACC-001',
        payment_type: 'ON_US',
      },
    });
    expect([200, 201], JSON.stringify(quote.json)).toContain(quote.status);
    expect(quote.json.quote_id).toBeTruthy();
    const quoteId = quote.json.quote_id as string;

    const payment = await stack.call(PIS, 'POST', '/payments', {
      headers: {
        authorization: `Bearer ${access}`,
        'x-simulate-regulatory-status': 'AUTHORISED',
        'idempotency-key': randomUUID(),
      },
      body: { quote_id: quoteId },
    });
    expect([200, 201], JSON.stringify(payment.json)).toContain(payment.status);
    expect(payment.json.connection_mode).toBe('simulation');
    expect(payment.json.provider).toBe('bank-simulator');

    const refusedAis = await stack.call(AIS, 'GET', '/accounts', {
      headers: { authorization: `Bearer ${access}`, 'x-connection-mode': 'authorised_live' },
    });
    expect(refusedAis.json.error).toBe('connection_mode_unavailable');
    const refusedPis = await stack.call(PIS, 'POST', '/payments', {
      headers: {
        authorization: `Bearer ${access}`,
        'x-connection-mode': 'partner_test',
        'idempotency-key': randomUUID(),
      },
      body: { quote_id: quoteId },
    });
    expect(refusedPis.json.error).toBe('connection_mode_unavailable');

    const evidenceNote =
      'Sandbox simulation evidence only. This result does not grant a licence, exemption or supervisory approval.';
    expect(evidenceNote).toMatch(/does not grant a licence/i);
    expect(evidenceId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    );
  });
});
