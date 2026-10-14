-- 0094_reglens_finding_lifecycle.sql
-- RegLens finding lifecycle (gap G-008). The review state becomes the finding's status, with eight
-- states and their allowed transitions held as configuration. Who may move a finding is part of the
-- configuration: SUBMITTER (an analysis service or a reviewer role) or REVIEWER (a named human
-- decision maker with fresh MFA, never a service). Nothing publishes without an APPROVED decision.
--
-- The scaffold finding that every run used to fabricate is retired: its text was a placeholder, not
-- analysis. Retiring appends a status log row for each; no row is deleted.

ALTER TABLE buffr_reglens_findings RENAME COLUMN hitl_status TO status;
ALTER INDEX IF EXISTS idx_buffr_reglens_findings_hitl RENAME TO idx_buffr_reglens_findings_status;
ALTER TABLE buffr_reglens_findings ALTER COLUMN status SET DEFAULT 'DETECTED';
ALTER TABLE buffr_reglens_findings ADD COLUMN IF NOT EXISTS validation JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE buffr_reglens_findings ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE buffr_reglens_findings ADD COLUMN IF NOT EXISTS published_by_user_id VARCHAR(36);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000094-0001-4000-8000-000000000001', 'reglens_finding_status', 'DETECTED', 'Detected', 1, true,
     '{"next": [{"to": "MECHANICALLY_VALIDATED", "by": "SUBMITTER"}, {"to": "REFINEMENT_REQUESTED", "by": "SUBMITTER"}, {"to": "ARCHIVED", "by": "REVIEWER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000002', 'reglens_finding_status', 'MECHANICALLY_VALIDATED', 'Citations verified against the corpus', 2, true,
     '{"next": [{"to": "HITL_PENDING", "by": "SUBMITTER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000003', 'reglens_finding_status', 'HITL_PENDING', 'Waiting for a human decision', 3, true,
     '{"next": [{"to": "APPROVED", "by": "REVIEWER"}, {"to": "REJECTED", "by": "REVIEWER"}, {"to": "REFINEMENT_REQUESTED", "by": "REVIEWER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000004', 'reglens_finding_status', 'REFINEMENT_REQUESTED', 'Needs changes before review', 4, true,
     '{"next": [{"to": "DETECTED", "by": "SUBMITTER"}, {"to": "ARCHIVED", "by": "REVIEWER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000005', 'reglens_finding_status', 'APPROVED', 'Approved by a human reviewer', 5, true,
     '{"next": [{"to": "PUBLISHED", "by": "REVIEWER"}, {"to": "ARCHIVED", "by": "REVIEWER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000006', 'reglens_finding_status', 'REJECTED', 'Rejected by a human reviewer', 6, true,
     '{"next": [{"to": "ARCHIVED", "by": "REVIEWER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000007', 'reglens_finding_status', 'PUBLISHED', 'Published', 7, true,
     '{"next": [{"to": "ARCHIVED", "by": "REVIEWER"}]}'::jsonb),
    ('b0000094-0001-4000-8000-000000000008', 'reglens_finding_status', 'ARCHIVED', 'Archived', 8, true,
     '{"next": []}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET label = EXCLUDED.label, sort_order = EXCLUDED.sort_order,
    active = EXCLUDED.active, metadata = EXCLUDED.metadata;

-- The four-value review domain is replaced by the lifecycle above.
UPDATE type_definition SET active = false WHERE domain = 'buffr_reglens_hitl_status';

-- Retire the scaffold placeholders, keeping the row and recording why.
INSERT INTO buffr_reglens_finding_status_log (status_log_id, org_id, finding_id, old_status, new_status, reason)
SELECT md5('reglens-scaffold-retire:' || id)::uuid::text, org_id, id, status, 'ARCHIVED',
       'placeholder finding created by the scaffold run, not analysis'
FROM buffr_reglens_findings
WHERE title LIKE 'Scaffold finding%' AND status <> 'ARCHIVED';
UPDATE buffr_reglens_findings SET status = 'ARCHIVED', updated_at = now()
WHERE title LIKE 'Scaffold finding%' AND status <> 'ARCHIVED';

-- Remaining rows move to the new state names.
INSERT INTO buffr_reglens_finding_status_log (status_log_id, org_id, finding_id, old_status, new_status, reason)
SELECT md5('reglens-state-map:' || id)::uuid::text, org_id, id, status,
       CASE status WHEN 'PENDING' THEN 'HITL_PENDING' ELSE 'REFINEMENT_REQUESTED' END,
       'state renamed when the lifecycle was introduced'
FROM buffr_reglens_findings WHERE status IN ('PENDING', 'REFINED');
UPDATE buffr_reglens_findings SET status = 'HITL_PENDING' WHERE status = 'PENDING';
UPDATE buffr_reglens_findings SET status = 'REFINEMENT_REQUESTED' WHERE status = 'REFINED';
