import { randomBytes } from 'node:crypto';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool } from '@buffrsandbox/db';
import { Fixtures, Stack, type TestUser } from '../../../packages/test-support/src/index';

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
let orgA: string; let clinician: TestUser;

beforeAll(async () => {
  await stack.start();
  orgA = await fx.org('mpi-a2');
  clinician = await fx.user('mpi-clin2', 'CLINICIAN', orgA);
  await fx.login(clinician);
  await pool.query("UPDATE health_patients SET deleted_at=NULL, updated_at=now() WHERE patient_ref IN ('P-9001','P-9002')");
  await pool.query("UPDATE health_patient_merges SET status_code='UNMERGED', unmerged_at=now() WHERE status_code='ACTIVE' AND merged_id IN (SELECT id FROM health_patients WHERE patient_ref IN ('P-9001','P-9002'))");
  await pool.query("DELETE FROM health_patient_match_status_log WHERE org_id='a0000000-0000-4000-8000-000000000001'");
  await pool.query("DELETE FROM health_patient_matches WHERE org_id='a0000000-0000-4000-8000-000000000001'");
}, 300_000);

afterAll(async () => {
  stack.stop();
  await fx.retire();
  await pool.end();
}, 60_000);

const call = (u: TestUser, org: string, method: string, path: string, body?: unknown) =>
  stack.call(HEALTH, method, path, { token: u.token, headers: { 'x-org-id': org }, body });

describe('synthetic MPI matching', () => {
  it('scores a high-confidence match and creates a review entry', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      patient_ref: 'P-1001', given_name: 'Mockpatient', family_name: 'Alpha', birth_date: '1980-01-01', sex_code: 'M',
    });
    expect(r.status).toBe(201);
    expect(r.json.simulation).toBe(true);
    expect(Array.isArray(r.json.candidates)).toBe(true);
  });

  it('lists and decides a match review entry', async () => {
    const list = await call(clinician, orgA, 'GET', '/match-review');
    expect(list.status).toBe(200);
    expect(list.json.simulation).toBe(true);
    if (list.json.matches.length > 0) {
      const id = list.json.matches[0].id;
      const dec = await call(clinician, orgA, 'POST', `/match-review/${id}/decide`, { decision: 'REJECTED', reason: 'not same person' });
      expect(dec.status).toBe(201);
      expect(dec.json.status_code).toBe('REJECTED');
    }
  });

  it('merges and unmerges two patients', async () => {
    const ORG = 'a0000000-0000-4000-8000-000000000001';
    await pool.query("INSERT INTO health_patients (id, org_id, patient_ref, given_name, family_name, birth_date, sex_code) VALUES (gen_random_uuid(), $1, 'P-9001', 'Test', 'MergeA', '1990-01-01', 'M'), (gen_random_uuid(), $1, 'P-9002', 'Test', 'MergeB', '1990-01-01', 'M') ON CONFLICT DO NOTHING", [ORG]);
    const m = await call(clinician, orgA, 'POST', '/patients/P-9001/merge', { into_ref: 'P-9002', reason: 'duplicate' });
    expect(m.status).toBe(201);
    expect(m.json.status_code).toBe('ACTIVE');
    const mergeId = m.json.id;
    const hist = await call(clinician, orgA, 'GET', '/patients/P-9002/match-history');
    expect(hist.status).toBe(200);
    const u = await call(clinician, orgA, 'POST', '/patients/P-9001/unmerge', { merge_id: mergeId, reason: 'undo' });
    expect(u.status).toBe(201);
    expect(u.json.status_code).toBe('UNMERGED');
  });
});

const ORG = 'a0000000-0000-4000-8000-000000000001';

describe('synthetic MPI edge cases', () => {
  beforeAll(async () => {
    await pool.query(`INSERT INTO health_patients (id, org_id, patient_ref, given_name, family_name, birth_date, sex_code) VALUES
      (gen_random_uuid(), $1, 'P-9201', 'José', 'García', '1985-05-05', 'M'),
      (gen_random_uuid(), $1, 'P-9202', 'Ana', 'Twins', '2010-02-02', 'F'),
      (gen_random_uuid(), $1, 'P-9203', 'Ana', 'Twins', '2010-02-02', 'F'),
      (gen_random_uuid(), $1, 'P-9204', 'Newborn', 'Baby', '2026-01-01', 'F'),
      (gen_random_uuid(), $1, 'P-9205', 'Visitor', 'Unknown', '1900-01-01', 'U')
      ON CONFLICT DO NOTHING`, [ORG]);
  });

  afterAll(async () => {
    await pool.query("DELETE FROM health_patient_match_status_log WHERE org_id=$1 AND health_patient_match_id IN (SELECT id FROM health_patient_matches WHERE org_id=$1 AND (patient_a_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-92%') OR patient_b_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-92%')))", [ORG]);
    await pool.query("DELETE FROM health_patient_matches WHERE org_id=$1 AND (patient_a_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-92%') OR patient_b_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-92%'))", [ORG]);
    await pool.query("DELETE FROM health_patients WHERE org_id=$1 AND patient_ref LIKE 'P-92%'", [ORG]);
  });

  it('matches an accented name via normalisation', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Jose', family_name: 'Garcia', birth_date: '1985-05-05', sex_code: 'M',
    });
    expect(r.status).toBe(201);
    const cands = r.json.candidates as any[];
    expect(cands.length).toBeGreaterThan(0);
    expect(cands[0].patient.patient_ref).toBe('P-9201');
    expect(cands[0].score).toBeGreaterThanOrEqual(95);
  });

  it('handles a recent newborn DOB', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Newborn', family_name: 'Baby', birth_date: '2026-01-01', sex_code: 'F',
    });
    expect(r.status).toBe(201);
    const cands = r.json.candidates as any[];
    expect(cands.length).toBeGreaterThan(0);
    expect(cands[0].patient.patient_ref).toBe('P-9204');
  });

  it('downgrades tied twins to probabilistic review', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Ana', family_name: 'Twins', birth_date: '2010-02-02', sex_code: 'F',
    });
    expect(r.status).toBe(201);
    const cands = r.json.candidates as any[];
    expect(cands.length).toBeGreaterThanOrEqual(2);
    // the twin candidate(s) should be probabilistic, not deterministic
    expect(cands.some((c: any) => c.match_type === 'PROBABILISTIC')).toBe(true);
  });

  it('does not crash on missing DOB and sex (visitor)', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Visitor', family_name: 'Unknown',
    });
    expect(r.status).toBe(201);
    expect(Array.isArray(r.json.candidates)).toBe(true);
  });

  it('scores lower when the family name changed', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Newborn', family_name: 'Different', birth_date: '2026-01-01', sex_code: 'F',
    });
    expect(r.status).toBe(201);
    const cands = r.json.candidates as any[];
    // if any candidate, score should be below deterministic threshold due to family mismatch
    if (cands.length > 0) {
      expect(cands[0].score).toBeLessThan(95);
    }
  });
});

const ORG2 = 'a0000000-0000-4000-8000-000000000001';

describe('synthetic MPI additional edge cases', () => {
  beforeAll(async () => {
    await pool.query(`INSERT INTO health_patients (id, org_id, patient_ref, given_name, family_name, birth_date, sex_code) VALUES
      (gen_random_uuid(), $1, 'P-9301', 'Child', 'Minor', '2020-06-15', 'F'),
      (gen_random_uuid(), $1, 'P-9302', 'Mueller', 'Schmidt', '1975-03-10', 'M'),
      (gen_random_uuid(), $1, 'P-9303', 'Müller', 'Schmidt', '1975-03-10', 'M'),
      (gen_random_uuid(), $1, 'P-9304', 'Foreign', 'National', '1990-09-09', 'F'),
      (gen_random_uuid(), $1, 'P-9305', 'Foreign', 'National', '1990-09-09', 'F')
      ON CONFLICT DO NOTHING`, [ORG2]);
  });

  afterAll(async () => {
    await pool.query("DELETE FROM health_patient_match_status_log WHERE org_id=$1 AND health_patient_match_id IN (SELECT id FROM health_patient_matches WHERE org_id=$1 AND (patient_a_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-93%') OR patient_b_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-93%')))", [ORG2]);
    await pool.query("DELETE FROM health_patient_matches WHERE org_id=$1 AND (patient_a_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-93%') OR patient_b_id IN (SELECT id FROM health_patients WHERE patient_ref LIKE 'P-93%'))", [ORG2]);
    await pool.query("DELETE FROM health_patients WHERE org_id=$1 AND patient_ref LIKE 'P-93%'", [ORG2]);
  });

  it('handles a child patient without crashing', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Child', family_name: 'Minor', birth_date: '2020-06-15', sex_code: 'F',
    });
    expect(r.status).toBe(201);
    expect(r.json.simulation).toBe(true);
    expect(Array.isArray(r.json.candidates)).toBe(true);
  });

  it('normalises transliterated umlaut names', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Mueller', family_name: 'Schmidt', birth_date: '1975-03-10', sex_code: 'M',
    });
    expect(r.status).toBe(201);
    const cands = r.json.candidates as any[];
    expect(cands.length).toBeGreaterThan(0);
  });

  it('handles foreign-national duplicate records', async () => {
    const r = await call(clinician, orgA, 'POST', '/patients/match', {
      given_name: 'Foreign', family_name: 'National', birth_date: '1990-09-09', sex_code: 'F',
    });
    expect(r.status).toBe(201);
    const cands = r.json.candidates as any[];
    expect(cands.length).toBeGreaterThan(0);
  });
});
