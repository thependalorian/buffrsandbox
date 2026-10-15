-- 0109_reglens_table_alignment.sql
-- M3-2 (DEC-19): the product prefix leaves the RegLens tables. See docs/migrations/M3-2-reglens-alignment.md.
-- Non-destructive: tables are renamed (rows, indexes, foreign keys follow), the old names remain as views.
-- Rollback: DROP VIEW the six old-name views; ALTER TABLE reglens_* RENAME TO buffr_reglens_*; delete the backfilled events.

ALTER TABLE buffr_reglens_runs RENAME TO reglens_runs;
ALTER TABLE buffr_reglens_findings RENAME TO reglens_findings;
ALTER TABLE buffr_reglens_instruments RENAME TO reglens_instruments;
ALTER TABLE buffr_reglens_provisions RENAME TO reglens_provisions;
ALTER TABLE buffr_reglens_run_status_log RENAME TO reglens_run_status_log;
ALTER TABLE buffr_reglens_finding_status_log RENAME TO reglens_finding_status_log;

CREATE VIEW buffr_reglens_runs AS SELECT * FROM reglens_runs;
CREATE VIEW buffr_reglens_findings AS SELECT * FROM reglens_findings;
CREATE VIEW buffr_reglens_instruments AS SELECT * FROM reglens_instruments;
CREATE VIEW buffr_reglens_provisions AS SELECT * FROM reglens_provisions;
CREATE VIEW buffr_reglens_run_status_log AS SELECT * FROM reglens_run_status_log;
CREATE VIEW buffr_reglens_finding_status_log AS SELECT * FROM reglens_finding_status_log;

-- fixed lists under the new names (the old rows stay)
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('m3-2:reglens_finding_type:' || code)::uuid, 'reglens_finding_type', code, label, sort_order, active, metadata
FROM type_definition WHERE domain = 'buffr_reglens_finding_class'
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('m3-2:reglens_run_mode:' || code)::uuid, 'reglens_run_mode', code, label, sort_order, active, metadata
FROM type_definition WHERE domain = 'buffr_reglens_run_mode'
ON CONFLICT (domain, code) DO NOTHING;
INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
SELECT md5('m3-2:reglens_run_status:' || code)::uuid, 'reglens_run_status', code, label, sort_order, active, metadata
FROM type_definition WHERE domain = 'buffr_reglens_run_status'
ON CONFLICT (domain, code) DO NOTHING;

-- Publication rule: an APPROVED review by a named user must exist for the finding.
CREATE OR REPLACE VIEW conformance_unapproved_reglens_publications AS
SELECT p.id::text
FROM reglens_publication_events p
WHERE NOT EXISTS (SELECT 1 FROM reglens_review_events e
                  WHERE e.finding_id = p.finding_id AND e.decision_code = 'APPROVED');

-- Backfill the immutable events from the decision columns (idempotent; ids derive from the finding id).
-- The decision is the status-log move made by the recorded reviewer into a decided state; the MFA time was
-- not stored, so the decision time is used and the reason says so.
INSERT INTO reglens_review_events (id, org_id, finding_id, decision_code, reason, decided_by_user_id, mfa_verified_at, created_at)
SELECT md5('m3-2:review:' || f.id)::uuid::text, f.org_id, f.id, l.new_status,
       coalesce(nullif(btrim(f.hitl_notes), ''), 'approved') || ' [backfill: MFA time was not recorded; decision time used]',
       f.hitl_by_user_id, f.hitl_at, f.hitl_at
FROM reglens_findings f
JOIN LATERAL (SELECT new_status FROM reglens_finding_status_log s
              WHERE s.finding_id = f.id AND s.new_status IN ('APPROVED', 'REJECTED', 'REFINEMENT_REQUESTED')
              ORDER BY s.changed_at DESC, s.status_log_id LIMIT 1) l ON true
WHERE f.hitl_by_user_id IS NOT NULL AND f.hitl_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM reglens_review_events e WHERE e.id = md5('m3-2:review:' || f.id)::uuid::text);

INSERT INTO reglens_publication_events (id, org_id, finding_id, approved_by_user_id, publication_ref, created_at)
SELECT md5('m3-2:publication:' || f.id)::uuid::text, f.org_id, f.id, f.published_by_user_id,
       'backfill: published ' || f.published_at::date, f.published_at
FROM reglens_findings f
WHERE f.published_by_user_id IS NOT NULL AND f.published_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM reglens_publication_events e WHERE e.finding_id = f.id);

COMMENT ON VIEW buffr_reglens_runs IS 'Compatibility view since 0109 (M3-2): the table is reglens_runs; dropped in M5';
COMMENT ON VIEW buffr_reglens_findings IS 'Compatibility view since 0109 (M3-2): the table is reglens_findings; dropped in M5';
COMMENT ON VIEW buffr_reglens_instruments IS 'Compatibility view since 0109 (M3-2): the table is reglens_instruments; dropped in M5';
COMMENT ON VIEW buffr_reglens_provisions IS 'Compatibility view since 0109 (M3-2): the table is reglens_provisions; dropped in M5';
COMMENT ON VIEW buffr_reglens_run_status_log IS 'Compatibility view since 0109 (M3-2): the table is reglens_run_status_log; dropped in M5';
COMMENT ON VIEW buffr_reglens_finding_status_log IS 'Compatibility view since 0109 (M3-2): the table is reglens_finding_status_log; dropped in M5';
