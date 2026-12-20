-- Compliance task manager and reporting templates: Beyond Compliance style task tracking and reusable reporting templates.
-- Sandbox only: synthetic data, no connection to real regulators or compliance systems.
-- Legal basis: Electronic Transactions Act 4 of 2019; NAMFISA sandbox guidance.
-- Rollback: drop the tables created here in reverse order, then delete the type_definition rows whose id starts md5('0244:...').

CREATE TABLE compliance_tasks (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    title                   VARCHAR(255) NOT NULL,
    description             TEXT,
    task_type_code          VARCHAR(64) NOT NULL,
    priority_code           VARCHAR(32) NOT NULL DEFAULT 'MEDIUM',
    due_date                DATE,
    assigned_to_user_id     UUID REFERENCES users (id),
    related_report_id       UUID,
    status                  VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_compliance_tasks_org_status_due ON compliance_tasks (org_id, status, due_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_compliance_tasks_org_type ON compliance_tasks (org_id, task_type_code) WHERE deleted_at IS NULL;

CREATE TABLE compliance_task_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    compliance_task_id      UUID NOT NULL REFERENCES compliance_tasks (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_compliance_task_status_log_org_parent ON compliance_task_status_log (org_id, compliance_task_id, changed_at);

CREATE TABLE reporting_templates (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    template_code           VARCHAR(64) NOT NULL,
    name                    VARCHAR(255) NOT NULL,
    report_type_code        VARCHAR(64),
    body                    JSONB NOT NULL DEFAULT '{}'::jsonb,
    version                 INTEGER NOT NULL DEFAULT 1,
    status                  VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_reporting_templates_org_status ON reporting_templates (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_reporting_templates_org_code ON reporting_templates (org_id, template_code) WHERE deleted_at IS NULL;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0244:compliance_task_status:OPEN')::uuid, 'compliance_task_status', 'OPEN', 'Open', 1, true, '{"next":["IN_PROGRESS","CANCELLED"]}'::jsonb),
    (md5('0244:compliance_task_status:IN_PROGRESS')::uuid, 'compliance_task_status', 'IN_PROGRESS', 'In progress', 2, true, '{"next":["COMPLETED","CANCELLED"]}'::jsonb),
    (md5('0244:compliance_task_status:COMPLETED')::uuid, 'compliance_task_status', 'COMPLETED', 'Completed', 3, true, '{"next":[]}'::jsonb),
    (md5('0244:compliance_task_status:CANCELLED')::uuid, 'compliance_task_status', 'CANCELLED', 'Cancelled', 4, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0244:compliance_task_type:REGULATORY_REPORT')::uuid, 'compliance_task_type', 'REGULATORY_REPORT', 'Regulatory report', 1, true, '{}'::jsonb),
    (md5('0244:compliance_task_type:REVIEW')::uuid, 'compliance_task_type', 'REVIEW', 'Review', 2, true, '{}'::jsonb),
    (md5('0244:compliance_task_type:APPROVAL')::uuid, 'compliance_task_type', 'APPROVAL', 'Approval', 3, true, '{}'::jsonb),
    (md5('0244:compliance_task_type:OTHER')::uuid, 'compliance_task_type', 'OTHER', 'Other', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0244:compliance_task_priority:LOW')::uuid, 'compliance_task_priority', 'LOW', 'Low', 1, true, '{}'::jsonb),
    (md5('0244:compliance_task_priority:MEDIUM')::uuid, 'compliance_task_priority', 'MEDIUM', 'Medium', 2, true, '{}'::jsonb),
    (md5('0244:compliance_task_priority:HIGH')::uuid, 'compliance_task_priority', 'HIGH', 'High', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0244:reporting_template_status:DRAFT')::uuid, 'reporting_template_status', 'DRAFT', 'Draft', 1, true, '{"next":["ACTIVE","RETIRED"]}'::jsonb),
    (md5('0244:reporting_template_status:ACTIVE')::uuid, 'reporting_template_status', 'ACTIVE', 'Active', 2, true, '{"next":["RETIRED"]}'::jsonb),
    (md5('0244:reporting_template_status:RETIRED')::uuid, 'reporting_template_status', 'RETIRED', 'Retired', 3, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0244:electronic_transaction_basis:COMPLIANCE_TASK_SIMULATION')::uuid, 'electronic_transaction_basis', 'COMPLIANCE_TASK_SIMULATION', 'Compliance task and template simulation', 22, true, '{"eta_sections":["Electronic Transactions Act 4 of 2019, section 17 (legal recognition of data messages)","Electronic Transactions Act 4 of 2019, section 21 (original information)","Electronic Transactions Act 4 of 2019, section 24 (retention of electronic records)","Electronic Transactions Act 4 of 2019, section 25 (admissibility and evidential weight)"],"sector_instruments":["NAMFISA sandbox guidance"],"services":["compliance-task-service"],"status":"PARTLY_CONFIRMED","note":"Simulation of compliance task management and reporting templates. Nothing connects to real regulators. Every state change writes audit evidence through recordAuditEvent.","basis_evidence":"Every state change writes audit evidence through recordAuditEvent (guard:legal-basis): origin and actor, organisation, time, resource and payload, in a hash-chained trail, meeting section 21(1)(a), section 24(1)(c) and section 25(3)."}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
