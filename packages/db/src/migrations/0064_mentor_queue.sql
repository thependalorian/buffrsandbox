-- 0064_mentor_queue.sql
-- QueueModal (docs/hackathon-service-design.md §6, "Mentor Queue" interactive
-- object) called a nonexistent `/api/v1/hackathon/mentor_queue` endpoint — no
-- backend for it existed anywhere. hackathon_mentors (0016) only tracks mentor
-- assignment, not a live request queue. Owned by hackathon-team-service, same as
-- hackathon_mentors.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('c0000064-0001-4000-8000-000000000001', 'mentor_queue_status', 'QUEUED', 'Queued', 1, true),
    ('c0000064-0001-4000-8000-000000000002', 'mentor_queue_status', 'IN_PROGRESS', 'In progress', 2, true),
    ('c0000064-0001-4000-8000-000000000003', 'mentor_queue_status', 'DONE', 'Done', 3, true),
    ('c0000064-0001-4000-8000-000000000004', 'mentor_queue_status', 'CANCELLED', 'Cancelled', 4, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS hackathon_mentor_queue_entries (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    event_id VARCHAR(36) NOT NULL REFERENCES hackathon_events(id),
    user_id VARCHAR(36) NOT NULL,
    topic TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    claimed_by_mentor_user_id VARCHAR(36),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ,
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_hackathon_mentor_queue_event
    ON hackathon_mentor_queue_entries (event_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS hackathon_mentor_queue_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    entry_id VARCHAR(36) NOT NULL REFERENCES hackathon_mentor_queue_entries(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
