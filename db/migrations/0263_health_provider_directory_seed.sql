-- Synthetic seed for the health provider directory: invented providers, facilities and practitioners. No real person or facility.

INSERT INTO health_providers (id, org_id, provider_ref, name, provider_type_code, status) VALUES
    (md5('0263:provider:HP-1001')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HP-1001', 'Imagined Clinic Alpha', 'CLINIC', 'ACTIVE'),
    (md5('0263:provider:HP-1002')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HP-1002', 'Sample Hospital Beta', 'HOSPITAL', 'ACTIVE'),
    (md5('0263:provider:HP-1003')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HP-1003', 'Test Laboratory Gamma', 'LABORATORY', 'ACTIVE')
ON CONFLICT DO NOTHING;

INSERT INTO health_facilities (id, org_id, facility_ref, name, facility_type_code, address, status) VALUES
    (md5('0263:facility:HF-1001')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HF-1001', 'Facility One', 'PRIMARY', 'Erf 1, Imagined Street, Imagined Town (invented address)', 'ACTIVE'),
    (md5('0263:facility:HF-1002')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HF-1002', 'Facility Two', 'SECONDARY', 'Erf 2, Imagined Street, Imagined Town (invented address)', 'ACTIVE'),
    (md5('0263:facility:HF-1003')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HF-1003', 'Facility Three', 'TERTIARY', 'Erf 3, Imagined Street, Imagined Town (invented address)', 'ACTIVE')
ON CONFLICT DO NOTHING;

INSERT INTO health_practitioners (id, org_id, practitioner_ref, name, profession_code, credential_status_code, status) VALUES
    (md5('0263:practitioner:HPRA-1001')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HPRA-1001', 'Dr. Aina Mockclinician', 'DOCTOR', 'VERIFIED', 'ACTIVE'),
    (md5('0263:practitioner:HPRA-1002')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HPRA-1002', 'Nurse Ben Ficthealth', 'NURSE', 'VERIFIED', 'ACTIVE'),
    (md5('0263:practitioner:HPRA-1003')::uuid, 'a0000000-0000-4000-8000-000000000001', 'HPRA-1003', 'Pharmacist Chloe Samplemed', 'PHARMACIST', 'PENDING', 'ACTIVE')
ON CONFLICT DO NOTHING;