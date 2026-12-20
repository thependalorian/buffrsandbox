-- CRAN policy adoption by configuration (Communications Act 8 of 2009; ICT sandbox policy development).
-- Sandbox only: synthetic data, no connection to real regulators.
-- Rollback: delete the rows inserted here.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0255:policy_family:CRAN_ICT_SANDBOX')::uuid, 'policy_family', 'CRAN_ICT_SANDBOX', 'CRAN ICT sandbox policy', 7, true,
     '{"regulator_code":"CRAN"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

INSERT INTO policy_definitions (id, org_id, policy_name, policy_version, family_code, status, rules, metadata) VALUES
    (md5('0255:policy_definition:cran.ict.sandbox')::uuid, 'a0000000-0000-4000-8000-000000000001',
     'cran.ict.sandbox', '2026.06.12', 'CRAN_ICT_SANDBOX', 'ACTIVE',
     '{ "accreditation_required": true, "sandbox_stage": "POLICY_DEVELOPMENT", "note": "Advisory configuration adopted by reference. CRAN accreditation is simulated." }'::jsonb,
     '{"note":"Adopted by configuration, not hardcoded in service logic.","fidelity":"Configuration"}'::jsonb)
ON CONFLICT (id) DO NOTHING;

INSERT INTO policy_definition_status_log (status_log_id, org_id, definition_id, old_status, new_status, reason) VALUES
    (md5('0255:policy_definition_status_log:cran')::uuid, 'a0000000-0000-4000-8000-000000000001',
     md5('0255:policy_definition:cran.ict.sandbox')::uuid, NULL, 'ACTIVE', 'seed: CRAN ICT sandbox policy configuration')
ON CONFLICT (status_log_id) DO NOTHING;
