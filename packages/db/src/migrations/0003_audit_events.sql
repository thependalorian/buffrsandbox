-- 0003_audit_events.sql — append-only + FORCE RLS (Phase 0a)

CREATE TABLE IF NOT EXISTS audit_events (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    actor_user_id VARCHAR(36),
    resource_type VARCHAR(64),
    resource_id VARCHAR(36),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    previous_signature VARCHAR(128),
    immutable_signature VARCHAR(128) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_events_org_created
    ON audit_events (org_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_events_type
    ON audit_events (org_id, event_type, created_at DESC);

ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS audit_events_insert_only ON audit_events;
CREATE POLICY audit_events_insert_only ON audit_events
    FOR INSERT
    WITH CHECK (true);

DROP POLICY IF EXISTS audit_events_select_all ON audit_events;
CREATE POLICY audit_events_select_all ON audit_events
    FOR SELECT
    USING (true);

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0007-4000-8000-000000000001', 'audit_event_type', 'AUTH_LOGIN', 'Login', 1, true),
    ('b0000001-0007-4000-8000-000000000002', 'audit_event_type', 'AUTH_MFA', 'MFA challenge', 2, true),
    ('b0000001-0007-4000-8000-000000000003', 'audit_event_type', 'APPLICATION_STATUS', 'Application status change', 3, true),
    ('b0000001-0007-4000-8000-000000000004', 'audit_event_type', 'CONSENT_GRANTED', 'Consent granted', 4, true),
    ('b0000001-0007-4000-8000-000000000005', 'audit_event_type', 'BREACH_ALERT', 'Cap breach alert', 5, true),
    ('b0000001-0007-4000-8000-000000000006', 'audit_event_type', 'EXIT_CERTIFICATE', 'Exit certificate issued', 6, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;
