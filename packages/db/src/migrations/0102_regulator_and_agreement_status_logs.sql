-- 0102_regulator_and_agreement_status_logs.sql
-- Stateful tables that lack a status log: regulators (has status) and testing_agreements (has none: gains status and its log). Additive: one new table, one new column with a default, backfill rows.
-- testing_agreements.status backfill: not signed = DRAFT; signed and ended = ENDED; signed and running or not yet ended = ACTIVE. Each row gets a log row saying so.
-- Rollback: DROP TABLE regulator_status_log, testing_agreement_status_log; ALTER TABLE testing_agreements DROP COLUMN status; DELETE the type_definition rows.

CREATE TABLE regulator_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    regulator_id       VARCHAR(36) NOT NULL REFERENCES regulators (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_regulator_status_log_reg ON regulator_status_log (org_id, regulator_id, changed_at);

INSERT INTO regulator_status_log (status_log_id, org_id, regulator_id, old_status, new_status, reason)
SELECT md5('regulator-status-backfill:' || id)::uuid, org_id, id, NULL, status, 'backfill when the status log was introduced'
FROM regulators r WHERE NOT EXISTS (SELECT 1 FROM regulator_status_log l WHERE l.regulator_id = r.id);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:testing_agreement_status:DRAFT')::uuid, 'testing_agreement_status', 'DRAFT', 'Draft', 1, true, '{}'::jsonb),
    (md5('m1:testing_agreement_status:ACTIVE')::uuid, 'testing_agreement_status', 'ACTIVE', 'Active', 2, true, '{}'::jsonb),
    (md5('m1:testing_agreement_status:ENDED')::uuid, 'testing_agreement_status', 'ENDED', 'Ended', 3, true, '{}'::jsonb),
    (md5('m1:testing_agreement_status:TERMINATED')::uuid, 'testing_agreement_status', 'TERMINATED', 'Terminated', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

ALTER TABLE testing_agreements ADD COLUMN status VARCHAR(50) NOT NULL DEFAULT 'DRAFT';
UPDATE testing_agreements SET status = CASE
    WHEN signed_at IS NULL THEN 'DRAFT'
    WHEN ends_at IS NOT NULL AND ends_at < now() THEN 'ENDED'
    ELSE 'ACTIVE' END;

CREATE TABLE testing_agreement_status_log (
    status_log_id        VARCHAR(36) PRIMARY KEY,
    org_id               VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    testing_agreement_id VARCHAR(36) NOT NULL REFERENCES testing_agreements (id),
    old_status           VARCHAR(50),
    new_status           VARCHAR(50) NOT NULL,
    reason               TEXT,
    changed_by_user_id   VARCHAR(36) REFERENCES users (id),
    changed_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_testing_agreement_status_log_ta ON testing_agreement_status_log (org_id, testing_agreement_id, changed_at);

INSERT INTO testing_agreement_status_log (status_log_id, org_id, testing_agreement_id, old_status, new_status, reason)
SELECT md5('testing-agreement-status-backfill:' || id)::uuid, org_id, id, NULL, status, 'backfill when the status column and log were introduced'
FROM testing_agreements t WHERE NOT EXISTS (SELECT 1 FROM testing_agreement_status_log l WHERE l.testing_agreement_id = t.id);

COMMENT ON TABLE regulator_status_log IS 'domain: 3 Regulators and supervisor tenants; class: audit; stateful: event';
COMMENT ON COLUMN regulator_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN regulator_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN regulator_status_log.regulator_id IS 'Reference to regulator';
COMMENT ON COLUMN regulator_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN regulator_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN regulator_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN regulator_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN regulator_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE testing_agreement_status_log IS 'domain: 9 Testing agreements; class: audit; stateful: event';
COMMENT ON COLUMN testing_agreement_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN testing_agreement_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN testing_agreement_status_log.testing_agreement_id IS 'Reference to testing agreement';
COMMENT ON COLUMN testing_agreement_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN testing_agreement_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN testing_agreement_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN testing_agreement_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN testing_agreement_status_log.changed_at IS 'When the change was made';
COMMENT ON COLUMN testing_agreements.status IS 'Current status code; allowed values are type_definition rows of domain testing_agreement_status';
