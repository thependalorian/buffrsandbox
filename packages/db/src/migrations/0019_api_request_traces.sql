-- 0019_api_request_traces.sql
-- Closes docs/prd.md's Observation Deck gap: "shows application/regulatory state, not
-- live technical telemetry (no per-request trace of a vendor's actual API traffic
-- during a test session)". Real per-request logging in bank-simulator-service and
-- open-banking-service (the two reference-bank services a regulator would actually
-- want to watch a fintech call), surfaced through observation-deck-service.
-- Append-only (no updated_at, no UPDATE) — same immutability pattern as audit_events,
-- without the FORCE RLS (this is operational telemetry, not the compliance-grade
-- immutable trail audit-service already owns).

CREATE TABLE IF NOT EXISTS api_request_traces (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    service VARCHAR(64) NOT NULL,
    method VARCHAR(10) NOT NULL,
    path VARCHAR(255) NOT NULL,
    status_code INT NOT NULL,
    duration_ms INT NOT NULL,
    institution_code VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_api_request_traces_org_created
    ON api_request_traces (org_id, service, created_at DESC);
