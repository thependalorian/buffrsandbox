-- 0116_reglens_column_alignment.sql
-- M5 (columns): RegLens takes the target column set. The human decision and the publication live in the immutable
-- reglens_review_events and reglens_publication_events (written by the service since 0109), so the duplicated hitl_*
-- and published_* columns on the finding go. finding_class becomes finding_type_code, mode becomes mode_code, and the
-- run's regulator becomes a reference (regulator_id) instead of free text. The six buffr_reglens_* compatibility views
-- are dropped, and the three legacy type_definition domains are retired (inactive; the rows stay for history).
-- Also: consent_status_log.changed_by_user_id gets its actor foreign key (decision D-04).
-- Rollback: re-add the dropped columns (nullable) and re-run the backfill from the event tables in reverse.

DROP VIEW buffr_reglens_runs;
DROP VIEW buffr_reglens_findings;
DROP VIEW buffr_reglens_instruments;
DROP VIEW buffr_reglens_provisions;
DROP VIEW buffr_reglens_run_status_log;
DROP VIEW buffr_reglens_finding_status_log;

-- Catch any decision or publication recorded in the columns but not yet in the events (idempotent, ids derive from the finding id).
INSERT INTO reglens_review_events (id, org_id, finding_id, decision_code, reason, decided_by_user_id, mfa_verified_at, created_at)
SELECT md5('m3-2:review:' || f.id)::uuid, f.org_id, f.id, l.new_status,
       coalesce(nullif(btrim(f.hitl_notes), ''), 'approved') || ' [backfill: MFA time was not recorded; decision time used]',
       f.hitl_by_user_id, f.hitl_at, f.hitl_at
FROM reglens_findings f
JOIN LATERAL (SELECT new_status FROM reglens_finding_status_log s
              WHERE s.finding_id = f.id AND s.new_status IN ('APPROVED', 'REJECTED', 'REFINEMENT_REQUESTED')
              ORDER BY s.changed_at DESC, s.status_log_id LIMIT 1) l ON true
WHERE f.hitl_by_user_id IS NOT NULL AND f.hitl_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM reglens_review_events e WHERE e.finding_id = f.id);
INSERT INTO reglens_publication_events (id, org_id, finding_id, approved_by_user_id, publication_ref, created_at)
SELECT md5('m3-2:publication:' || f.id)::uuid, f.org_id, f.id, f.published_by_user_id,
       'backfill: published ' || f.published_at::date, f.published_at
FROM reglens_findings f
WHERE f.published_by_user_id IS NOT NULL AND f.published_at IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM reglens_publication_events e WHERE e.finding_id = f.id);

ALTER TABLE reglens_findings RENAME COLUMN finding_class TO finding_type_code;
ALTER TABLE reglens_findings DROP COLUMN hitl_notes;
ALTER TABLE reglens_findings DROP COLUMN hitl_by_user_id;
ALTER TABLE reglens_findings DROP COLUMN hitl_at;
ALTER TABLE reglens_findings DROP COLUMN published_at;
ALTER TABLE reglens_findings DROP COLUMN published_by_user_id;

ALTER TABLE reglens_runs RENAME COLUMN mode TO mode_code;
ALTER TABLE reglens_runs ADD COLUMN regulator_id UUID REFERENCES regulators (id);
UPDATE reglens_runs r SET regulator_id = g.id
FROM regulators g WHERE g.code = r.regulator_code AND g.org_id = 'a0000000-0000-4000-8000-000000000001'::uuid AND g.deleted_at IS NULL;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM reglens_runs WHERE regulator_code IS NOT NULL AND regulator_id IS NULL) THEN
    RAISE EXCEPTION 'reglens_runs holds a regulator_code that matches no regulator; fix the rows before dropping the column';
  END IF;
END $$;
ALTER TABLE reglens_runs DROP COLUMN regulator_code;
COMMENT ON COLUMN reglens_runs.regulator_id IS 'Reference to the regulator whose rules the run searched, null for a run across regulators';
COMMENT ON COLUMN reglens_runs.mode_code IS 'Code from the type_definition domain reglens_run_mode';
COMMENT ON COLUMN reglens_findings.finding_type_code IS 'Code from the type_definition domain reglens_finding_type';

UPDATE type_definition SET active = false
WHERE domain IN ('buffr_reglens_finding_class', 'buffr_reglens_run_mode', 'buffr_reglens_run_status');

ALTER TABLE consent_status_log ADD CONSTRAINT fk_consent_status_log_changed_by_user_id FOREIGN KEY (changed_by_user_id) REFERENCES users (id);
