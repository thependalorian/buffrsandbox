import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * The triangular verification sequence across the real services: consent, statistics agency, population register, proof of life.
 * No header trust.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(
  ROOT,
  [
    { name: 'identity-service' }, { name: 'audit-service' }, { name: 'key-management-service' }, { name: 'consent-service' },
    { name: 'nprs-simulator-service' }, { name: 'nsa-simulator-service' }, { name: 'proof-of-life-service' }, { name: 'digital-id-service' },
  ],
  {
    MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    KMS_MASTER_KEY: Buffer.alloc(32, 7).toString('base64'),
    KMS_AUDIT_MASTER_KEY: Buffer.alloc(32, 9).toString('base64'),
    SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
    UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
    UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
    UPSTREAM_KEYS: 'http://127.0.0.1:{key-management-service}',
    UPSTREAM_CONSENTS: 'http://127.0.0.1:{consent-service}',
    UPSTREAM_NPRS: 'http://127.0.0.1:{nprs-simulator-service}',
    UPSTREAM_NSA: 'http://127.0.0.1:{nsa-simulator-service}',
    UPSTREAM_PROOF_OF_LIFE: 'http://127.0.0.1:{proof-of-life-service}',
    UPSTREAM_DIGITAL_ID: 'http://127.0.0.1:{digital-id-service}',
    NPRS_ID_PEPPER: 'test-pepper',
  },
);
const fx = new Fixtures(pool, stack);
const DID = 'digital-id-service';
let org: string; let user: TestUser;
const as = () => ({ token: user.token, headers: { 'x-org-id': org } });
const call = (svc: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  stack.call(svc, method, path, { token: user.token, headers: { 'x-org-id': org, ...headers }, body });

beforeAll(async () => {
  await stack.start();
  org = await fx.org('tvm');
  user = await fx.user('tvm', 'INNOVATOR_USER', org);
  await fx.login(user);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

/** A document number the synthetic outcome function accepts (see digital-id-service syntheticOutcome). */
function verifiableNumber() {
  for (;;) {
    const n = `NA${Math.floor(1e8 + Math.random() * 9e8)}`;
    if (parseInt(createHash('sha256').update(n).digest('hex').slice(-2), 16) % 10 !== 0) return n;
  }
}

async function person(opts: { match?: boolean; life?: boolean } = {}) {
  const nationalId = `${Math.floor(1e10 + Math.random() * 9e10)}`;
  const party = (await pool.query(`INSERT INTO synthetic_parties (id, org_id, party_type_code, institution_code, external_ref, display_name) VALUES ($1, $2, 'PERSON', 'FNB', $3, 'TVM test') RETURNING id`, [randomUUID(), org, `tvm-${randomUUID()}`])).rows[0].id;
  const subject = (await call('nprs-simulator-service', 'POST', '/subjects', { synthetic_party_id: party, national_id: nationalId })).json.id as string;
  if (opts.match !== false) await call('nprs-simulator-service', 'POST', '/match', { national_id: nationalId });
  if (opts.life !== false) await call('proof-of-life-service', 'POST', '/checks', { nprs_identity_record_id: subject, method_code: 'MOBILE', template: randomUUID() });
  const ver = await call(DID, 'POST', '/verifications', { applicant_ref: `app-${randomUUID()}`, full_name: 'Test Person', document_type: 'NAMIBIAN_E_ID', document_number: verifiableNumber() });
  expect(ver.json.status).toBe('VERIFIED');
  return { nationalId, subject, verificationId: ver.json.id as string };
}

async function grantedConsent() {
  const c = await call('consent-service', 'POST', '/consents', { subject_ref: `subj-${randomUUID()}`, grantee_org_id: org, scope_code: 'ID_VERIFICATION_RESULT', purpose: 'tvm test' });
  const g = await call('consent-service', 'POST', `/consents/${c.json.id}/grant`, {});
  expect(g.json.status, JSON.stringify(g.json)).toBe('GRANTED');
  return c.json.id as string;
}

const run = (p: { verificationId: string; nationalId: string }, consentId: string, over: object = {}, headers: Record<string, string> = {}) =>
  call(DID, 'POST', `/verifications/${p.verificationId}/registry-check`, { national_id: p.nationalId, region_code: 'ER', constituency_code: 'ER-ARANDIS', consent_id: consentId, ...over }, headers);

describe('triangular verification', () => {
  it('passes every step in order when the person is matched, alive and has consented, and records the share', async () => {
    const p = await person();
    const consent = await grantedConsent();
    const r = await run(p, consent);
    expect(r.status, JSON.stringify(r.json)).toBe(201);
    expect(r.json.outcome).toBe('ACTIVE');
    expect(r.json.steps.map((s: { step: string }) => s.step)).toEqual(['CONSENT', 'ADDRESS_GEOGRAPHY', 'IDENTITY_MATCH', 'PROOF_OF_LIFE']);
    expect(r.json.steps.every((s: { ok: boolean }) => s.ok)).toBe(true);
    expect(r.json.share_recorded).toBe(true);
    const shares = (await call('consent-service', 'GET', `/consents/${consent}/shares`)).json.shares;
    expect(shares.some((s: { shared_resource_ref: string }) => s.shared_resource_ref === p.verificationId)).toBe(true);
    expect((await pool.query(`SELECT status_returned FROM id_verification_checks WHERE request_id = $1 AND requester_ref = 'tvm'`, [p.verificationId])).rows[0].status_returned).toBe('ACTIVE');
    expect((await pool.query(`SELECT count(*)::int AS n FROM nprs_match_events WHERE id_verification_request_id = $1`, [p.verificationId])).rows[0].n).toBe(1);
    expect((await pool.query(`SELECT count(*)::int AS n FROM audit_events WHERE event_type = 'ID_TVM_CHECK' AND resource_id = $1`, [p.verificationId])).rows[0].n).toBe(1);
  });

  it('reads nothing from the registers without a granted consent for this purpose', async () => {
    const p = await person();
    const requested = (await call('consent-service', 'POST', '/consents', { subject_ref: 's', grantee_org_id: org, scope_code: 'ID_VERIFICATION_RESULT', purpose: 'p' })).json.id;
    expect((await run(p, requested)).json).toMatchObject({ error: 'consent_required', consent_status: 'REQUESTED' });
    const wrongScope = (await call('consent-service', 'POST', '/consents', { subject_ref: 's', grantee_org_id: org, scope_code: 'TAX_CERTIFICATE', purpose: 'p' })).json.id;
    await call('consent-service', 'POST', `/consents/${wrongScope}/grant`, {});
    expect((await run(p, wrongScope)).status).toBe(403);
    expect((await run(p, randomUUID())).status).toBe(403);
    expect((await pool.query(`SELECT count(*)::int AS n FROM nprs_match_events WHERE id_verification_request_id = $1`, [p.verificationId])).rows[0].n).toBe(0);
  });

  it('fails a wrong address before the register is asked, and an unknown person', async () => {
    const p = await person();
    const consent = await grantedConsent();
    const wrong = await run(p, consent, { region_code: 'HA' });
    expect(wrong.json.outcome).toBe('FAILED');
    expect(wrong.json.steps.find((s: { step: string }) => s.step === 'ADDRESS_GEOGRAPHY')).toMatchObject({ ok: false, detail: { reason: 'constituency_not_in_region' } });
    const stranger = await run(p, consent, { national_id: '99999999999' });
    expect(stranger.json.outcome).toBe('FAILED');
    expect(stranger.json.steps.find((s: { step: string }) => s.step === 'IDENTITY_MATCH')).toMatchObject({ ok: false, detail: { result: 'NOT_FOUND' } });
  });

  it('sends a person with a death signal, or an overdue or missing life check, to manual review', async () => {
    const consent = await grantedConsent();
    const dead = await person();
    await call('nprs-simulator-service', 'POST', `/subjects/${dead.subject}/death-signal`, { source_code: 'CITIZEN_REPORT' });
    const d = await run(dead, consent);
    expect(d.json.outcome).toBe('FLAGGED_MANUAL_REVIEW');
    expect(d.json.steps.find((s: { step: string }) => s.step === 'IDENTITY_MATCH').detail.result).toBe('DECEASED_FLAGGED');
    expect(d.json.steps.find((s: { step: string }) => s.step === 'PROOF_OF_LIFE').detail.reasons).toContain('DEATH_SIGNAL_PENDING');
    const noLife = await person({ life: false });
    const n = await run(noLife, consent);
    expect(n.json.outcome).toBe('FLAGGED_MANUAL_REVIEW');
    expect(n.json.steps.find((s: { step: string }) => s.step === 'PROOF_OF_LIFE').detail.reasons).toContain('LIFE_UNKNOWN');
    const down = await person();
    const u = await run(down, consent, {}, { 'x-nprs-fault': 'UNAVAILABLE' });
    expect(u.json.outcome).toBe('FLAGGED_MANUAL_REVIEW');
    expect(u.json.steps.find((s: { step: string }) => s.step === 'IDENTITY_MATCH')).toMatchObject({ ok: false, detail: { result: 'PENDING' } });
  });

  it('needs a verified digital-ID verification, a session and a complete request', async () => {
    const consent = await grantedConsent();
    const rejected = await (async () => {
      for (;;) {
        const n = `NA${Math.floor(1e8 + Math.random() * 9e8)}`;
        if (parseInt(createHash('sha256').update(n).digest('hex').slice(-2), 16) % 10 === 0) {
          return (await call(DID, 'POST', '/verifications', { applicant_ref: 'r', full_name: 'R', document_type: 'NAMIBIAN_E_ID', document_number: n })).json.id as string;
        }
      }
    })();
    expect((await run({ verificationId: rejected, nationalId: '1' }, consent)).status).toBe(403);
    expect((await call(DID, 'POST', `/verifications/${randomUUID()}/registry-check`, { national_id: '1', region_code: 'ER', constituency_code: 'ER-ARANDIS', consent_id: consent })).status).toBe(404);
    expect((await call(DID, 'POST', `/verifications/${rejected}/registry-check`, { national_id: '1' })).status).toBe(400);
    expect((await stack.call(DID, 'POST', `/verifications/${rejected}/registry-check`, { body: {} })).status).toBe(401);
  });
});
