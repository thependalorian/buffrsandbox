-- reporting_templates is a configuration table (registered in scripts/lib/target-rules.mjs configTables).
-- Its status column is metadata, not a state machine, so a _status_log companion is not required.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0261:conformance_exception:missing_status_log:reporting_templates')::uuid, 'conformance_exception', 'missing_status_log:reporting_templates', 'reporting_templates has no status log (configuration table)', 1, true, '{"reason":"configuration table; status is metadata, not a state machine","owner":"Database owner"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;