-- 0075_pii_attestations.sql
-- D35/D36 — a signed, regulator-presentable artifact confirming the synthetic
-- seed contains no real-PII-shaped data (Namibian ID numbers, real mobile
-- numbers, non-synthetic email domains). Owner: synthetic-data-service.
-- Append-only artifact log, same shape as org_export_artifacts (0074) —
-- no status transitions, so no companion _status_log table.

CREATE TABLE IF NOT EXISTS pii_attestations (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    requested_by_user_id VARCHAR(36),
    records_scanned INTEGER NOT NULL,
    findings_count INTEGER NOT NULL,
    findings JSONB NOT NULL DEFAULT '[]'::jsonb,
    passed BOOLEAN NOT NULL,
    content_hash VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pii_attestations_org
    ON pii_attestations (org_id, created_at DESC);
