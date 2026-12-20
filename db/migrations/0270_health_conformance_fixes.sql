-- Event logs are immutable: no soft delete.
ALTER TABLE health_break_glass_events DROP COLUMN IF EXISTS deleted_at;

-- health_fhir_resources.resource_id is a FHIR resource id (an identifier issued outside this database), not a foreign key.
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0270:conformance_exception:ref:health_fhir_resources.resource_id')::uuid, 'conformance_exception', 'ref:health_fhir_resources.resource_id', 'A FHIR resource id issued outside this database', 1, true, '{"category":"EXTERNAL_REFERENCE","owner":"Database owner","review_by":"2027-01-14"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;