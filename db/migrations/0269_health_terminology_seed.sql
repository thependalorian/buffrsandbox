INSERT INTO health_code_systems (id, org_id, code, name, version, status) VALUES
    (md5('0269:cs:ICD10')::uuid, 'a0000000-0000-4000-8000-000000000001', 'ICD-10', 'International Classification of Diseases, 10th Revision (sandbox copy)', '2019', 'ACTIVE'),
    (md5('0269:cs:LOINC')::uuid, 'a0000000-0000-4000-8000-000000000001', 'LOINC', 'Logical Observation Identifiers Names and Codes (sandbox copy)', '2.73', 'ACTIVE')
ON CONFLICT DO NOTHING;

INSERT INTO health_concept_codes (id, org_id, code_system_id, code, display, status) VALUES
    (md5('0269:cc:ICD10:I10')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0269:cs:ICD10')::uuid, 'I10', 'Essential (primary) hypertension', 'ACTIVE'),
    (md5('0269:cc:ICD10:E11')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0269:cs:ICD10')::uuid, 'E11', 'Type 2 diabetes mellitus', 'ACTIVE'),
    (md5('0269:cc:LOINC:BP')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0269:cs:LOINC')::uuid, '85354-9', 'Blood pressure panel', 'ACTIVE'),
    (md5('0269:cc:LOINC:GLUCOSE')::uuid, 'a0000000-0000-4000-8000-000000000001', md5('0269:cs:LOINC')::uuid, '2339-0', 'Glucose, serum or plasma', 'ACTIVE')
ON CONFLICT DO NOTHING;