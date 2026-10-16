-- Decision types a supervisor records against an application (regulator_decision_events.decision_type_code).
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('713ef289-19a5-4952-8264-7c32edc8b4ad', 'regulator_decision_type', 'PROGRAMME_OUTCOME', 'Outcome of a regulatory programme, one of the fintech_programme_outcome codes', 10, true, '{"decision_domain": "fintech_programme_outcome"}'::jsonb),
    ('6c4a1640-f043-4e97-b061-09f1297c81c7', 'regulator_decision_type', 'ADMISSION', 'Admission to the sandbox: admit or decline', 20, true, '{"decision_domain": "regulator_admission_decision"}'::jsonb),
    ('32c9abbe-b153-413b-9b75-3a68e34d9307', 'regulator_admission_decision', 'ADMIT', 'Admit the application to the sandbox', 10, true, '{}'::jsonb),
    ('fb40f461-69b1-4677-ba10-2d3204a2ad8a', 'regulator_admission_decision', 'DECLINE', 'Decline the application', 20, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
