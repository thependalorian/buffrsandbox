-- RegLens quality metrics and bias audit results.
-- Sandbox only: synthetic data, no connection to real regulators.
-- Rollback: drop the tables created here, then delete the type_definition rows whose id starts md5('0250:...').

CREATE TABLE reglens_quality_metrics (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    run_id                  UUID,
    metric_code             VARCHAR(128) NOT NULL,
    metric_value            NUMERIC(15,4),
    payload                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    captured_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_reglens_quality_metrics_org_run ON reglens_quality_metrics (org_id, run_id) WHERE deleted_at IS NULL;

CREATE TABLE reglens_bias_audit_results (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    run_id                  UUID,
    finding_code            VARCHAR(128) NOT NULL,
    result                  VARCHAR(64) NOT NULL,
    payload                 JSONB NOT NULL DEFAULT '{}'::jsonb,
    captured_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_reglens_bias_audit_results_org_run ON reglens_bias_audit_results (org_id, run_id) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0250:bias_audit_result:PASS')::uuid, 'bias_audit_result', 'PASS', 'Pass', 1, true, '{}'::jsonb),
    (md5('0250:bias_audit_result:FAIL')::uuid, 'bias_audit_result', 'FAIL', 'Fail', 2, true, '{}'::jsonb),
    (md5('0250:bias_audit_result:REVIEW')::uuid, 'bias_audit_result', 'REVIEW', 'Needs review', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
