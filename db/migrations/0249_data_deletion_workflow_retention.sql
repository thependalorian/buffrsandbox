-- Data deletion workflow and retention matrix.
-- Sandbox only: synthetic data, no connection to real data subjects or regulators.
-- Rollback: drop the tables created here in reverse order, then delete the type_definition rows whose id starts md5('0249:...').

CREATE TABLE data_deletion_requests (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    target_table            VARCHAR(128) NOT NULL,
    target_id               UUID NOT NULL,
    reason                  TEXT,
    status                  VARCHAR(50) NOT NULL DEFAULT 'REQUESTED',
    requested_by_user_id    UUID REFERENCES users (id),
    approved_by_user_id     UUID REFERENCES users (id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_data_deletion_requests_org_status ON data_deletion_requests (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE data_deletion_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    data_deletion_request_id UUID NOT NULL REFERENCES data_deletion_requests (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_data_deletion_status_log_org_parent ON data_deletion_status_log (org_id, data_deletion_request_id, changed_at);

CREATE TABLE retention_matrix (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    table_name              VARCHAR(128) NOT NULL,
    retention_period_days   INTEGER NOT NULL,
    legal_basis             TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_retention_matrix_org_table ON retention_matrix (org_id, table_name) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0249:deletion_status:REQUESTED')::uuid, 'deletion_status', 'REQUESTED', 'Requested', 1, true, '{"next":["APPROVED","REJECTED"]}'::jsonb),
    (md5('0249:deletion_status:APPROVED')::uuid, 'deletion_status', 'APPROVED', 'Approved', 2, true, '{"next":["EXECUTED","REJECTED"]}'::jsonb),
    (md5('0249:deletion_status:REJECTED')::uuid, 'deletion_status', 'REJECTED', 'Rejected', 3, true, '{"next":[]}'::jsonb),
    (md5('0249:deletion_status:EXECUTED')::uuid, 'deletion_status', 'EXECUTED', 'Executed', 4, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
