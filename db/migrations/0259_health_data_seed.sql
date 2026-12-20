-- Synthetic seed for the health data simulation: invented patients and invented health records. No real person, no real clinical fact.
-- Owned by the platform operator organisation. Rollback: soft delete the rows seeded here (deleted_at), never hard delete.

INSERT INTO health_patients (id, org_id, patient_ref, given_name, family_name, birth_date, sex_code) VALUES
    (md5('0259:patient:P-1001')::uuid, 'a0000000-0000-4000-8000-000000000001', 'P-1001', 'Aina', 'Mockpatient', '1985-03-12', 'FEMALE'),
    (md5('0259:patient:P-1002')::uuid, 'a0000000-0000-4000-8000-000000000001', 'P-1002', 'Ben', 'Fictpatient', '1972-08-22', 'MALE'),
    (md5('0259:patient:P-1003')::uuid, 'a0000000-0000-4000-8000-000000000001', 'P-1003', 'Chloe', 'Samplepatient', '2010-11-05', 'FEMALE')
ON CONFLICT DO NOTHING;

INSERT INTO health_encounters (id, org_id, patient_id, facility_code, practitioner_code, encounter_type_code, started_at, ended_at) VALUES
    (md5('0259:enc:P-1001:1')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, 'FAC-CLINIC-A', 'PRAC-001', 'OUTPATIENT', '2026-09-01T09:00:00Z', '2026-09-01T09:30:00Z'),
    (md5('0259:enc:P-1001:2')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, 'FAC-LAB-B', 'PRAC-002', 'OUTPATIENT', '2026-09-03T10:00:00Z', '2026-09-03T10:15:00Z'),
    (md5('0259:enc:P-1002:1')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1002')::uuid, 'FAC-CLINIC-A', 'PRAC-001', 'EMERGENCY', '2026-09-10T14:00:00Z', '2026-09-10T16:00:00Z'),
    (md5('0259:enc:P-1003:1')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1003')::uuid, 'FAC-CLINIC-A', 'PRAC-003', 'OUTPATIENT', '2026-09-12T08:00:00Z', '2026-09-12T08:20:00Z')
ON CONFLICT DO NOTHING;

INSERT INTO health_observations (id, org_id, patient_id, encounter_id, category_code, code, value_text, unit, observed_at) VALUES
    (md5('0259:obs:P-1001:bp')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, md5('0259:enc:P-1001:1')::uuid, 'VITAL', 'BP_SYSTOLIC', '128', 'mmHg', '2026-09-01T09:05:00Z'),
    (md5('0259:obs:P-1001:hr')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, md5('0259:enc:P-1001:1')::uuid, 'VITAL', 'HEART_RATE', '72', 'bpm', '2026-09-01T09:05:00Z'),
    (md5('0259:obs:P-1001:glucose')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, md5('0259:enc:P-1001:2')::uuid, 'LAB', 'GLUCOSE_FASTING', '5.4', 'mmol/L', '2026-09-03T10:10:00Z'),
    (md5('0259:obs:P-1002:bp')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1002')::uuid, md5('0259:enc:P-1002:1')::uuid, 'VITAL', 'BP_SYSTOLIC', '160', 'mmHg', '2026-09-10T14:10:00Z')
ON CONFLICT DO NOTHING;

INSERT INTO health_conditions (id, org_id, patient_id, code, status_code, onset_date) VALUES
    (md5('0259:cond:P-1001:htn')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, 'I10', 'CHRONIC', '2024-01-01'),
    (md5('0259:cond:P-1002:dm2')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1002')::uuid, 'E11', 'ACTIVE', '2025-06-01')
ON CONFLICT DO NOTHING;

INSERT INTO health_medications (id, org_id, patient_id, code, status_code, prescribed_on) VALUES
    (md5('0259:med:P-1001:amlodipine')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, 'AML-5MG', 'ACTIVE', '2024-01-15'),
    (md5('0259:med:P-1002:metformin')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1002')::uuid, 'MET-500MG', 'ACTIVE', '2025-06-10')
ON CONFLICT DO NOTHING;

INSERT INTO health_allergies (id, org_id, patient_id, substance_code, reaction, severity_code) VALUES
    (md5('0259:alg:P-1001:penicillin')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1001')::uuid, 'PENICILLIN', 'Rash', 'MODERATE'),
    (md5('0259:alg:P-1003:peanut')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0259:patient:P-1003')::uuid, 'PEANUT', 'Anaphylaxis', 'SEVERE')
ON CONFLICT DO NOTHING;