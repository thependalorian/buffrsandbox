-- Framework change control (section 1.2): a change is reviewed by every supervisor it touches and takes effect only on the custodian's
-- dated approval. The request therefore records which supervisors it touches, and approval needs a review from each of them.
-- Additive. Rollback: drop the column.

ALTER TABLE framework_change_requests ADD COLUMN touches_regulator_codes JSONB NOT NULL DEFAULT '[]'::jsonb;
