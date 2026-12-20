-- Health diagnostics chain (G-092): order -> specimen -> result -> report -> critical result -> amendment.
-- Synthetic simulation only. Owned by health-data-service.
-- Rollback: drop the stateful tables and their status logs; delete type_definition rows whose domain starts with diagnostic_.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0300:diagnostic_status:ORDERED')::uuid, 'diagnostic_status', 'ORDERED', 'Ordered', 1, true, '{"source":"Buffr Sandbox synthetic health"}'::jsonb),
    (md5('0300:diagnostic_status:SPECIMEN_COLLECTED')::uuid, 'diagnostic_status', 'SPECIMEN_COLLECTED', 'Specimen collected', 2, true, '{"source":"Buffr Sandbox synthetic health"}'::jsonb),
    (md5('0300:diagnostic_status:RESULTED')::uuid, 'diagnostic_status', 'RESULTED', 'Resulted', 3, true, '{"source":"Buffr Sandbox synthetic health"}'::jsonb),
    (md5('0300:diagnostic_status:REPORTED')::uuid, 'diagnostic_status', 'REPORTED', 'Reported', 4, true, '{"source":"Buffr Sandbox synthetic health"}'::jsonb),
    (md5('0300:diagnostic_status:AMENDED')::uuid, 'diagnostic_status', 'AMENDED', 'Amended', 5, true, '{"source":"Buffr Sandbox synthetic health"}'::jsonb),
    (md5('0300:diagnostic_status:CANCELLED')::uuid, 'diagnostic_status', 'CANCELLED', 'Cancelled', 6, true, '{"source":"Buffr Sandbox synthetic health"}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0300:electronic_transaction_basis:HEALTH_DIAGNOSTICS_SIMULATION')::uuid, 'electronic_transaction_basis', 'HEALTH_DIAGNOSTICS_SIMULATION', 'Synthetic health diagnostics chain simulation', 27, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 19 (writing)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["Synthetic data only; no live health system connection"],"services":["health-data-service"],"status":"SIMULATION","note":"Simulation of diagnostic orders, specimens, results, reports, critical results and amendments with invented data."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

CREATE TABLE diagnostic_orders (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    patient_id UUID REFERENCES health_patients(id),
    order_ref VARCHAR(64) NOT NULL,
    test_code VARCHAR(64) NOT NULL,
    test_name VARCHAR(255),
    ordering_provider_id UUID,
    status VARCHAR(32) NOT NULL DEFAULT 'ORDERED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, order_ref)
);

CREATE TABLE diagnostic_order_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    diagnostic_order_id UUID NOT NULL REFERENCES diagnostic_orders(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE diagnostic_specimens (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    specimen_ref VARCHAR(64) NOT NULL,
    diagnostic_order_id UUID REFERENCES diagnostic_orders(id),
    collection_site VARCHAR(255),
    collected_at TIMESTAMPTZ,
    status VARCHAR(32) NOT NULL DEFAULT 'ORDERED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, specimen_ref)
);

CREATE TABLE diagnostic_specimen_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    diagnostic_specimen_id UUID NOT NULL REFERENCES diagnostic_specimens(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE diagnostic_results (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    result_ref VARCHAR(64) NOT NULL,
    diagnostic_order_id UUID REFERENCES diagnostic_orders(id),
    specimen_id UUID REFERENCES diagnostic_specimens(id),
    value_text VARCHAR(512),
    value_numeric NUMERIC(15,4),
    unit VARCHAR(64),
    reference_range VARCHAR(128),
    abnormal_flag VARCHAR(32),
    status VARCHAR(32) NOT NULL DEFAULT 'RESULTED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, result_ref)
);

CREATE TABLE diagnostic_result_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    diagnostic_result_id UUID NOT NULL REFERENCES diagnostic_results(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE diagnostic_reports (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    report_ref VARCHAR(64) NOT NULL,
    diagnostic_order_id UUID REFERENCES diagnostic_orders(id),
    summary TEXT,
    status VARCHAR(32) NOT NULL DEFAULT 'REPORTED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, report_ref)
);

CREATE TABLE diagnostic_report_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    diagnostic_report_id UUID NOT NULL REFERENCES diagnostic_reports(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE diagnostic_critical_results (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    critical_ref VARCHAR(64) NOT NULL,
    diagnostic_result_id UUID REFERENCES diagnostic_results(id),
    notified_to VARCHAR(255),
    notified_at TIMESTAMPTZ,
    acknowledged_by_user_id UUID REFERENCES users(id),
    acknowledged_at TIMESTAMPTZ,
    status VARCHAR(32) NOT NULL DEFAULT 'RESULTED',
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ,
    UNIQUE (org_id, critical_ref)
);

CREATE TABLE diagnostic_critical_result_status_log (
    status_log_id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    diagnostic_critical_result_id UUID NOT NULL REFERENCES diagnostic_critical_results(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id UUID REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE diagnostic_amendments (
    id UUID PRIMARY KEY,
    org_id UUID NOT NULL REFERENCES organizations(org_id),
    amendment_ref VARCHAR(64) NOT NULL,
    diagnostic_report_id UUID REFERENCES diagnostic_reports(id),
    diagnostic_result_id UUID REFERENCES diagnostic_results(id),
    reason TEXT NOT NULL,
    old_value TEXT,
    new_value TEXT,
    created_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (org_id, amendment_ref)
);
