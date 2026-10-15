-- 0028_nps_fmi_cycles.sql
-- ACH settlement cycles + NISS priority queue. IPS remains always-on (no cut-off).

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0113-4000-8000-000000000001', 'namclear_cycle_status', 'OPEN', 'Cycle open for submissions', 1, true, '{}'::jsonb),
    ('b0000001-0113-4000-8000-000000000002', 'namclear_cycle_status', 'CLOSED', 'Cut-off passed / closed', 2, true, '{}'::jsonb),
    ('b0000001-0113-4000-8000-000000000003', 'namclear_cycle_weekday', 'WEEKDAY', 'Monday–Friday', 1, true, '{}'::jsonb),
    ('b0000001-0113-4000-8000-000000000004', 'namclear_cycle_weekday', 'SATURDAY', 'Saturday', 2, true, '{}'::jsonb),
    ('b0000001-0114-4000-8000-000000000001', 'niss_queue_status', 'QUEUED', 'Queued', 1, true, '{}'::jsonb),
    ('b0000001-0114-4000-8000-000000000002', 'niss_queue_status', 'DRAINED', 'Drained / settled', 2, true, '{}'::jsonb),
    ('b0000001-0114-4000-8000-000000000003', 'niss_queue_status', 'CANCELLED', 'Cancelled', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS namclear_settlement_cycles (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    weekday_code VARCHAR(32) NOT NULL,
    label VARCHAR(64) NOT NULL,
    cut_off_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    closed_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_namclear_cycles_org_status
    ON namclear_settlement_cycles (org_id, status, cut_off_at) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS namclear_settlement_cycle_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    cycle_id VARCHAR(36) NOT NULL REFERENCES namclear_settlement_cycles(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS niss_settlement_queue (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    settlement_id VARCHAR(36) NOT NULL REFERENCES niss_settlements(id),
    priority_code VARCHAR(32) NOT NULL DEFAULT 'RETAIL',
    status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_niss_queue_org_status
    ON niss_settlement_queue (org_id, status, priority_code) WHERE deleted_at IS NULL;

-- Seed two open weekday-style cycles relative to migration time (demo); operators can close via API.
INSERT INTO namclear_settlement_cycles (id, org_id, weekday_code, label, cut_off_at, status, metadata) VALUES
    ('c4000001-0001-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001', 'WEEKDAY', 'Weekday noon cycle (12h00)',
     date_trunc('day', now() AT TIME ZONE 'Africa/Windhoek') AT TIME ZONE 'Africa/Windhoek' + interval '12 hours',
     'OPEN', '{"timezone":"Africa/Windhoek"}'::jsonb),
    ('c4000001-0001-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000001', 'WEEKDAY', 'Weekday afternoon cycle (16h40)',
     date_trunc('day', now() AT TIME ZONE 'Africa/Windhoek') AT TIME ZONE 'Africa/Windhoek' + interval '16 hours 40 minutes',
     'OPEN', '{"timezone":"Africa/Windhoek"}'::jsonb),
    ('c4000001-0001-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000001', 'SATURDAY', 'Saturday cut-off (13h00)',
     date_trunc('week', now() AT TIME ZONE 'Africa/Windhoek') AT TIME ZONE 'Africa/Windhoek' + interval '5 days 13 hours',
     'OPEN', '{"timezone":"Africa/Windhoek"}'::jsonb)
ON CONFLICT (id) DO NOTHING;
