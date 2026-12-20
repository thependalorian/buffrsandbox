import { randomBytes, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type Res, type TestUser } from '../../../packages/test-support/src/index';

const ROOT = join(process.cwd(), '../..');
const pool = getPool();
const env: Record<string, string> = {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: `test-${randomBytes(16).toString('hex')}`,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  UPSTREAM_AUDIT: 'http://127.0.0.1:{audit-service}',
  UPSTREAM_CONSENTS: 'http://127.0.0.1:{consent-service}',
};
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'audit-service' }, { name: 'consent-service' }, { name: 'health-data-service' }], env);
const fx = new Fixtures(pool, stack);
const HEALTH = 'health-data-service';
const NOTE = 'Sandbox simulation. Not a real health record and not evidence of a clinical fact.';
let orgA: string; let orgB: string; let userA: TestUser; let userB: TestUser; let vendor: TestUser; let clinician: TestUser;

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('health-a');
  orgB = await fx.org('health-b');
  userA = await fx.user('health-a', 'INNOVATOR_USER', orgA);
  userB = await fx.user('health-b', 'INNOVATOR_USER', orgB);
  vendor = await fx.user('vendor', 'VENDOR', orgA);
  clinician = await fx.user('clinician', 'CLINICIAN', orgA);
  for (const u of [userA, userB, vendor, clinician]) await fx.login(u);
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (u: TestUser, org: string, method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
  stack.call(HEALTH, method, path, { token: u.token, headers: { 'x-org-id': org, ...headers }, body });
const labelled = (r: Res) => { expect(r.json.simulation).toBe(true); expect(r.json.simulation_note).toBe(NOTE); };

describe('health data simulation', () => {
  it('seeds three invented patients', async () => {
    const n = await pool.query(`SELECT count(*)::int AS n FROM health_patients WHERE deleted_at IS NULL AND patient_ref IN ('P-1001','P-1002','P-1003')`);
    expect(n.rows[0].n).toBe(3);
  });

  it('labels health and every answer as a simulation', async () => {
    const h = await stack.call(HEALTH, 'GET', '/health');
    expect(h.status).toBe(200);
    labelled(h);
    labelled(await call(userA, orgA, 'GET', '/patients'));
  });

  it('lists and fetches patients', async () => {
    const list = await call(userA, orgA, 'GET', '/patients?name=mockpatient');
    expect(list.status).toBe(200);
    labelled(list);
    expect(list.json.patients.length).toBeGreaterThanOrEqual(1);
    const one = await call(userA, orgA, 'GET', '/patients/P-1001');
    expect(one.status).toBe(200);
    expect(one.json.patient.patient_ref).toBe('P-1001');
    labelled(one);
  });

  it('returns a summary with counts', async () => {
    const s = await call(userA, orgA, 'GET', '/patients/P-1001/summary');
    expect(s.status).toBe(200);
    labelled(s);
    expect(s.json.counts.conditions).toBeGreaterThanOrEqual(1);
    expect(s.json.counts.observations).toBeGreaterThanOrEqual(2);
    expect(s.json.counts.allergies).toBeGreaterThanOrEqual(1);
    expect(s.json.counts.medications).toBeGreaterThanOrEqual(1);
  });

  it('returns observations, conditions, medications, allergies, encounters', async () => {
    const obs = await call(userA, orgA, 'GET', '/patients/P-1001/observations?category=VITAL');
    expect(obs.status).toBe(200);
    labelled(obs);
    expect(obs.json.observations.length).toBeGreaterThanOrEqual(1);
    const cond = await call(userA, orgA, 'GET', '/patients/P-1001/conditions');
    expect(cond.status).toBe(200);
    labelled(cond);
    const med = await call(userA, orgA, 'GET', '/patients/P-1001/medications');
    expect(med.status).toBe(200);
    labelled(med);
    const alg = await call(userA, orgA, 'GET', '/patients/P-1001/allergies');
    expect(alg.status).toBe(200);
    labelled(alg);
    const enc = await call(userA, orgA, 'GET', '/patients/P-1001/encounters');
    expect(enc.status).toBe(200);
    labelled(enc);
  });

  it('logs an access check as granted for a clinician and denied for others', async () => {
    const granted = await call(clinician, orgA, 'POST', '/access-check', { patient_ref: 'P-1001', purpose_code: 'CONTINUITY_OF_CARE', data_categories: ['observations'] });
    expect(granted.status).toBe(201);
    labelled(granted);
    expect(granted.json.outcome_code).toBe('GRANTED');
    const denied = await call(userA, orgA, 'POST', '/access-check', { patient_ref: 'P-1001', purpose_code: 'CONTINUITY_OF_CARE', data_categories: ['observations'] });
    expect(denied.status).toBe(201);
    expect(denied.json.outcome_code).toBe('DENIED');
    const emergency = await call(userA, orgA, 'POST', '/access-check', { patient_ref: 'P-1001', purpose_code: 'EMERGENCY', data_categories: ['observations'] });
    expect(emergency.json.outcome_code).toBe('GRANTED');
    expect(emergency.json.emergency).toBe(true);
    const logged = await pool.query(`SELECT count(*)::int AS n FROM health_access_log WHERE patient_id = (SELECT id FROM health_patients WHERE patient_ref = 'P-1001')`);
    expect(logged.rows[0].n).toBeGreaterThanOrEqual(3);
  });

  it('shares the patient register across organisations (platform-owned MPI) while logging the requester org', async () => {
    const other = await call(userB, orgB, 'GET', '/patients/P-1001');
    expect(other.status).toBe(200);
    labelled(other);
    const access = await call(userB, orgB, 'POST', '/access-check', { patient_ref: 'P-1001', purpose_code: 'CONTINUITY_OF_CARE', data_categories: ['observations'] });
    expect(access.status).toBe(201);
    const row = await pool.query(`SELECT requester_org_id::text AS o FROM health_access_log WHERE id = $1`, [access.json.id]);
    expect(row.rows[0].o).toBe(orgB);
  });

  it('refuses a call with no session and a session whose role is not permitted', async () => {
    expect((await stack.call(HEALTH, 'GET', '/patients')).status).toBe(401);
    const denied = await call(vendor, orgA, 'GET', '/patients');
    expect(denied.status).toBe(403);
    labelled(denied);
  });

  it('accepts a platform service call with the service token', async () => {
    const r = await stack.call(HEALTH, 'GET', '/patients?name=mockpatient', { headers: { 'x-service-token': env.SANDBOX_SERVICE_TOKEN, 'x-org-id': orgA } });
    expect(r.status).toBe(200);
    expect(r.json.patients.length).toBeGreaterThanOrEqual(1);
  });

  it('returns 404 for an unknown patient', async () => {
    expect((await call(userA, orgA, 'GET', '/patients/P-9999')).status).toBe(404);
  });

  it('validates a FHIR resource and reports missing fields', async () => {
    const bad = await call(userA, orgA, 'POST', '/fhir/validate', { resource_type: 'Observation', payload: { resourceType: 'Observation' } });
    expect(bad.status).toBe(201); labelled(bad);
    expect(bad.json.valid).toBe(false);
    expect(bad.json.errors).toContain('missing_subject');
    const good = await call(userA, orgA, 'POST', '/fhir/validate', { resource_type: 'Observation', payload: { resourceType: 'Observation', subject: 'P-1001', code: 'x', status: 'final' } });
    expect(good.status).toBe(201); expect(good.json.valid).toBe(true);
  });

  it('processes a FHIR bundle transaction and records entries', async () => {
    const b = await call(userA, orgA, 'POST', '/fhir/bundle', { type: 'transaction', entries: [{ request: { method: 'POST', url: 'Observation' }, resource: { resourceType: 'Observation', subject: 'P-1001', code: 'x', status: 'final' } }] });
    expect(b.status).toBe(201); labelled(b);
    expect(b.json.bundle_type).toBe('transaction');
    expect(b.json.response.entries[0].status).toBe('201 Created');
  });

  it('searches FHIR resources with _count and _id filters', async () => {
    const rid = 'SEARCH-' + Date.now();
    const created = await call(userA, orgA, 'POST', '/fhir/resources', { resource_type: 'Patient', resource_id: rid, payload: { resourceType: 'Patient', id: rid } });
    expect(created.status).toBe(201);
    const byId = await call(userA, orgA, 'GET', `/fhir/resources?_id=${rid}`);
    expect(byId.status).toBe(200); labelled(byId);
    expect(byId.json.resources.length).toBeGreaterThanOrEqual(1);
    const limited = await call(userA, orgA, 'GET', '/fhir/resources?_count=1');
    expect(limited.json.resources.length).toBeLessThanOrEqual(1);
  });

  it('returns version history for a FHIR resource', async () => {
    const rid = 'HIST-' + Date.now();
    const created = await call(userA, orgA, 'POST', '/fhir/resources', { resource_type: 'Patient', resource_id: rid, payload: { resourceType: 'Patient', id: rid } });
    expect(created.status).toBe(201);
    const v = await call(userA, orgA, 'POST', `/fhir/resources/${created.json.id}/version`, { payload: { resourceType: 'Patient', id: rid, active: false } });
    expect(v.status).toBe(201);
    const h = await call(userA, orgA, 'GET', `/fhir/resources/${created.json.id}/history`);
    expect(h.status).toBe(200); labelled(h);
    expect(h.json.total).toBeGreaterThanOrEqual(2);
  });

  it('lists FHIR profiles with required fields', async () => {
    const p = await call(userA, orgA, 'GET', '/fhir/profiles');
    expect(p.status).toBe(200); labelled(p);
    expect(p.json.profiles.length).toBeGreaterThanOrEqual(2);
    expect(p.json.profiles[0].required).toBeDefined();
  });

  it('looks up, validates and translates terminology codes', async () => {
    // find a code system and concept
    const systems = await call(userA, orgA, 'GET', '/terminology/code-systems');
    expect(systems.status).toBe(200);
    const sys = systems.json.code_systems[0];
    const concepts = await call(userA, orgA, 'GET', `/terminology/concepts?system=${sys.code}`);
    const concept = concepts.json.concepts[0];
    const lookup = await call(userA, orgA, 'POST', `/terminology/code-systems/${sys.id}/lookup`, { code: concept.code });
    expect(lookup.status).toBe(201); labelled(lookup);
    expect(lookup.json.found).toBe(true);
    // value set validate-code
    const vs = await call(userA, orgA, 'POST', '/terminology/value-sets', { code: 'VS-TEST-' + Date.now(), name: 'VS Test', code_system_id: sys.id });
    const vc = await call(userA, orgA, 'POST', `/terminology/value-sets/${vs.json.id}/validate-code`, { code: concept.code });
    expect(vc.status).toBe(201); labelled(vc);
    expect(vc.json.result).toBe(true);
  });

  it('exercises patient rights flows (delegation, correction, deletion)', async () => {
    // delegation
    const del = await call(userA, orgA, 'POST', '/patients/P-1001/delegations', { delegate_ref: 'REP-1', scope: 'READ' });
    expect(del.status).toBe(201); labelled(del);
    const rev = await call(userA, orgA, 'POST', `/delegations/${del.json.id}/revoke`, { reason: 'no longer needed' });
    expect(rev.status).toBe(201); labelled(rev);
    expect(rev.json.status_code).toBe('REVOKED');
    // correction request
    const targetId = '00000000-0000-4000-8000-000000000099';
    const corr = await call(userA, orgA, 'POST', '/patients/P-1001/correction-requests', { target_table: 'health_conditions', target_id: targetId, requested_change: 'fix code' });
    expect(corr.status).toBe(201); labelled(corr);
    const appr = await call(userA, orgA, 'POST', `/correction-requests/${corr.json.id}/approve`, { reason: 'verified' });
    expect(appr.status).toBe(201); labelled(appr);
    expect(appr.json.status_code).toBe('APPROVED');
    // deletion request
    const dr = await call(userA, orgA, 'POST', '/deletion-requests', { patient_ref: 'P-1001' });
    expect(dr.status).toBe(201); labelled(dr);
    const rej = await call(userA, orgA, 'POST', `/deletion-requests/${dr.json.id}/reject`, { reason: 'retention required' });
    expect(rej.status).toBe(201); labelled(rej);
  });

  it('records a break-glass event as granted', async () => {
    const bg = await call(userA, orgA, 'POST', '/break-glass', { patient_ref: 'P-1001', justification: 'emergency access for continuity' });
    expect(bg.status).toBe(201); labelled(bg);
    expect(bg.json.emergency).toBe(true);
    expect(bg.json.outcome_code).toBe('GRANTED');
  });

  it('parses HL7, DICOM and NAM-X adapter messages', async () => {
    const hl7 = await call(userA, orgA, 'POST', '/adapters/messages', { protocol_code: 'HL7', message_ref: 'MSG-HL7', payload: 'MSH|^~\\&|A|B|C|D|20240101||ADT^A01|1|P|2.5\rPID|1||P-1001^^^MRN||DOE^JOHN\rOBX|1|NM|8867-4||72' });
    const parsed = await call(userA, orgA, 'POST', `/adapters/messages/${hl7.json.id}/parse`, { protocol_code: 'HL7' });
    expect(parsed.status).toBe(201); labelled(parsed);
    expect(parsed.json.parsed.segment_count).toBe(3);
    expect(parsed.json.parsed.patient_ref).toBe('P-1001');
    expect(parsed.json.parsed.observation_count).toBe(1);
    const dicom = await call(userA, orgA, 'POST', '/adapters/messages', { protocol_code: 'DICOM', message_ref: 'MSG-DIC', payload: 'DICOM (0008,0018) 1.2.3.4.5 Transfer Syntax' });
    const dp = await call(userA, orgA, 'POST', `/adapters/messages/${dicom.json.id}/parse`, { protocol_code: 'DICOM' });
    expect(dp.json.parsed.tag_count).toBeGreaterThanOrEqual(1);
    expect(dp.json.parsed.sop_instance_uid).toBe('1.2.3.4.5');
    const namx = await call(userA, orgA, 'POST', '/adapters/messages', { protocol_code: 'NAM-X', message_ref: 'MSG-NX', payload: 'payload-data' });
    const np = await call(userA, orgA, 'POST', `/adapters/messages/${namx.json.id}/parse`, { protocol_code: 'NAM-X' });
    expect(np.json.parsed.simulation).toBe(true);
    expect(np.json.parsed.live_connection).toBe(false);
  });
});
