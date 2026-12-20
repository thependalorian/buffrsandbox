-- 0271_health_consent_canonical_adapter.sql
-- Registers the HEALTH_DATA consent type in the canonical consent_type domain and
-- adds a non-destructive reference column so health-data-service can link each
-- health consent record to its canonical consent-service record (adapter pattern,
-- DEC-30). health-data-service no longer writes consent_records directly; it
-- delegates grant/revoke/decision to consent-service over HTTP.

INSERT INTO type_definition (id, domain, code, label, active)
VALUES (gen_random_uuid(), 'consent_type', 'HEALTH_DATA', 'Health data access consent', true)
ON CONFLICT (domain, code) DO NOTHING;

ALTER TABLE health_consent_records
  ADD COLUMN IF NOT EXISTS consent_service_record_id UUID NULL;

COMMENT ON COLUMN health_consent_records.consent_service_record_id IS
  'Reference to the canonical consent-service consent_records.id for this health consent (adapter). NULL for legacy rows pending backfill.';