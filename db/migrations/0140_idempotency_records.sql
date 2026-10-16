-- Remembered responses for any POST that carries an Idempotency-Key, written by the shared interceptor of every service. A record is immutable; one that has expired is soft-deleted and replaced.
CREATE TABLE idempotency_records (
    id              UUID PRIMARY KEY,
    org_id          UUID NOT NULL REFERENCES organizations (org_id),
    scope           VARCHAR(200) NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL,
    request_hash    CHAR(64) NOT NULL,
    response_status INTEGER NOT NULL,
    response_body   JSONB NOT NULL,
    expires_at      TIMESTAMPTZ NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_idempotency_records_active ON idempotency_records (org_id, scope, idempotency_key) WHERE deleted_at IS NULL;
CREATE INDEX idx_idempotency_records_expiry ON idempotency_records (org_id, expires_at) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('6da677bd-32aa-4f8c-8b96-48a5a4f5387e', 'idempotency_policy', 'RETENTION_HOURS', 'Hours a remembered response is replayed for the same key', 1, true, '{"value": 24}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
