-- Incident types for the virtual asset compliance service and tax assessment failures.
-- Sandbox only. Legal basis: Namibia Virtual Assets Act; NamRA VAT Act 2000; Electronic Transactions Act 4 of 2019.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0241:incident_type:VIRTUAL_ASSET_EVENT_REJECTED')::uuid, 'incident_type', 'VIRTUAL_ASSET_EVENT_REJECTED', 'Virtual asset event rejected', 100, true, '{"taxonomy":"buffr_sandbox","owner":"Platform lead"}'::jsonb),
    (md5('0241:incident_type:TAX_ASSESSMENT_FAILED')::uuid, 'incident_type', 'TAX_ASSESSMENT_FAILED', 'Tax assessment failed', 101, true, '{"taxonomy":"buffr_sandbox","owner":"Platform lead"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
