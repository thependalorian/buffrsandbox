-- 0096_incidents_data_requests_and_registers.sql
-- Incidents and timeline, data requests, disposition and deletion tombstones, vendor and capability registers, audit chain anchors, workspace resets (target domains 11, 64 to 68, 59). Additive.
-- Generated from db/target/schema.sql (approved under DEC-17). Keys are VARCHAR(36) like the current schema; they become UUID in phase M4 together with every other key.
-- Rollback: DROP TABLE the tables created here in reverse order (they are empty and unused until M3 or later) and DELETE the type_definition rows added.

CREATE TABLE incidents (
    id                  VARCHAR(36) PRIMARY KEY,
    org_id              VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    incident_type_code  VARCHAR(64) NOT NULL,
    severity_code       VARCHAR(64) NOT NULL,
    application_id      VARCHAR(36) REFERENCES sandbox_applications (id),
    title               VARCHAR(500) NOT NULL,
    description         TEXT NOT NULL,
    status              VARCHAR(50) NOT NULL,
    detected_at         TIMESTAMPTZ NOT NULL,
    reported_by_user_id VARCHAR(36) REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE INDEX idx_incidents_status ON incidents (org_id, status, detected_at) WHERE deleted_at IS NULL;

CREATE TABLE incident_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    incident_id        VARCHAR(36) NOT NULL REFERENCES incidents (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_incident_status_log_i ON incident_status_log (org_id, incident_id, changed_at);

CREATE TABLE incident_timeline_events (
    id            VARCHAR(36) PRIMARY KEY,
    org_id        VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    incident_id   VARCHAR(36) NOT NULL REFERENCES incidents (id),
    event_type_code VARCHAR(64) NOT NULL,
    note          TEXT NOT NULL,
    actor_user_id VARCHAR(36) REFERENCES users (id),
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_incident_timeline_events_i ON incident_timeline_events (org_id, incident_id, created_at);

CREATE TABLE data_requests (
    id                VARCHAR(36) PRIMARY KEY,
    org_id            VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    request_type_code VARCHAR(64) NOT NULL,
    subject_ref_hash  CHAR(64) NOT NULL,
    status            VARCHAR(50) NOT NULL,
    due_at            TIMESTAMPTZ NOT NULL,
    completed_at      TIMESTAMPTZ,
    handled_by_user_id VARCHAR(36) REFERENCES users (id),
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_data_requests_status ON data_requests (org_id, status, due_at) WHERE deleted_at IS NULL;

CREATE TABLE data_request_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    data_request_id    VARCHAR(36) NOT NULL REFERENCES data_requests (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_data_request_status_log_r ON data_request_status_log (org_id, data_request_id, changed_at);

CREATE TABLE disposition_tasks (
    id                VARCHAR(36) PRIMARY KEY,
    org_id            VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    subject_type_code VARCHAR(64) NOT NULL,
    subject_id        VARCHAR(36) NOT NULL,
    disposition_code  VARCHAR(64) NOT NULL,
    due_at            TIMESTAMPTZ NOT NULL,
    completed_at      TIMESTAMPTZ,
    status            VARCHAR(50) NOT NULL,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at        TIMESTAMPTZ
);
CREATE INDEX idx_disposition_tasks_due ON disposition_tasks (org_id, status, due_at) WHERE deleted_at IS NULL;

CREATE TABLE disposition_task_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    disposition_task_id VARCHAR(36) NOT NULL REFERENCES disposition_tasks (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_disposition_task_status_log_t ON disposition_task_status_log (org_id, disposition_task_id, changed_at);

CREATE TABLE deletion_tombstone_events (
    id                  VARCHAR(36) PRIMARY KEY,
    org_id              VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    disposition_task_id VARCHAR(36) NOT NULL REFERENCES disposition_tasks (id),
    subject_type_code   VARCHAR(64) NOT NULL,
    subject_hash        CHAR(64) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_deletion_tombstone_events_t ON deletion_tombstone_events (org_id, disposition_task_id);

CREATE TABLE vendor_register_entries (
    id               VARCHAR(36) PRIMARY KEY,
    org_id           VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    vendor_kind_code VARCHAR(64) NOT NULL,
    name             VARCHAR(255) NOT NULL,
    purpose          TEXT NOT NULL,
    data_categories  JSONB NOT NULL DEFAULT '[]'::jsonb,
    contract_ref     TEXT,
    status           VARCHAR(50) NOT NULL,
    review_due_at    TIMESTAMPTZ,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at       TIMESTAMPTZ
);
CREATE INDEX idx_vendor_register_entries_status ON vendor_register_entries (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE vendor_register_entry_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    vendor_register_entry_id VARCHAR(36) NOT NULL REFERENCES vendor_register_entries (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_vendor_register_entry_status_log_e ON vendor_register_entry_status_log (org_id, vendor_register_entry_id, changed_at);

CREATE TABLE capability_register_entries (
    id                  VARCHAR(36) PRIMARY KEY,
    org_id              VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    code                VARCHAR(100) NOT NULL,
    capability_sentence TEXT NOT NULL,
    owning_service      VARCHAR(100) NOT NULL,
    status              VARCHAR(50) NOT NULL,
    evidence_item_id    VARCHAR(36) REFERENCES evidence_items (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at          TIMESTAMPTZ
);
CREATE UNIQUE INDEX uq_capability_register_entries_code ON capability_register_entries (org_id, code) WHERE deleted_at IS NULL;

CREATE TABLE capability_register_entry_status_log (
    status_log_id      VARCHAR(36) PRIMARY KEY,
    org_id             VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    capability_register_entry_id VARCHAR(36) NOT NULL REFERENCES capability_register_entries (id),
    old_status         VARCHAR(50),
    new_status         VARCHAR(50) NOT NULL,
    reason             TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users (id),
    changed_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_capability_register_entry_status_log_e ON capability_register_entry_status_log (org_id, capability_register_entry_id, changed_at);

CREATE TABLE audit_chain_anchor_events (
    id                  VARCHAR(36) PRIMARY KEY,
    org_id              VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    head_event_id       VARCHAR(36) NOT NULL REFERENCES audit_events (id),
    head_signature      VARCHAR(128) NOT NULL,
    anchored_by_user_id VARCHAR(36) REFERENCES users (id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_chain_anchor_events_org ON audit_chain_anchor_events (org_id, created_at);

CREATE TABLE workspace_reset_events (
    id                   VARCHAR(36) PRIMARY KEY,
    org_id               VARCHAR(36) NOT NULL REFERENCES organizations (org_id),
    workspace_id         VARCHAR(36) NOT NULL REFERENCES workspaces (id),
    reason               TEXT NOT NULL,
    requested_by_user_id VARCHAR(36) REFERENCES users (id),
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_workspace_reset_events_w ON workspace_reset_events (org_id, workspace_id, created_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:incident_status:OPEN')::uuid, 'incident_status', 'OPEN', 'Open', 1, true, '{}'::jsonb),
    (md5('m1:incident_status:CONTAINED')::uuid, 'incident_status', 'CONTAINED', 'Contained', 2, true, '{}'::jsonb),
    (md5('m1:incident_status:RESOLVED')::uuid, 'incident_status', 'RESOLVED', 'Resolved', 3, true, '{}'::jsonb),
    (md5('m1:incident_status:CLOSED')::uuid, 'incident_status', 'CLOSED', 'Closed', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:incident_type:PARTICIPANT_REPORT')::uuid, 'incident_type', 'PARTICIPANT_REPORT', 'Participant report', 1, true, '{}'::jsonb),
    (md5('m1:incident_type:SECURITY')::uuid, 'incident_type', 'SECURITY', 'Security', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:incident_severity:LOW')::uuid, 'incident_severity', 'LOW', 'Low', 1, true, '{}'::jsonb),
    (md5('m1:incident_severity:MEDIUM')::uuid, 'incident_severity', 'MEDIUM', 'Medium', 2, true, '{}'::jsonb),
    (md5('m1:incident_severity:HIGH')::uuid, 'incident_severity', 'HIGH', 'High', 3, true, '{}'::jsonb),
    (md5('m1:incident_severity:CRITICAL')::uuid, 'incident_severity', 'CRITICAL', 'Critical', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:incident_event_type:NOTE')::uuid, 'incident_event_type', 'NOTE', 'Note', 1, true, '{}'::jsonb),
    (md5('m1:incident_event_type:CONTAINMENT')::uuid, 'incident_event_type', 'CONTAINMENT', 'Containment', 2, true, '{}'::jsonb),
    (md5('m1:incident_event_type:NOTIFICATION')::uuid, 'incident_event_type', 'NOTIFICATION', 'Notification', 3, true, '{}'::jsonb),
    (md5('m1:incident_event_type:RESOLUTION')::uuid, 'incident_event_type', 'RESOLUTION', 'Resolution', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:data_request_type:ACCESS')::uuid, 'data_request_type', 'ACCESS', 'Access', 1, true, '{}'::jsonb),
    (md5('m1:data_request_type:DELETION')::uuid, 'data_request_type', 'DELETION', 'Deletion', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:data_request_status:RECEIVED')::uuid, 'data_request_status', 'RECEIVED', 'Received', 1, true, '{}'::jsonb),
    (md5('m1:data_request_status:IN_PROGRESS')::uuid, 'data_request_status', 'IN_PROGRESS', 'In progress', 2, true, '{}'::jsonb),
    (md5('m1:data_request_status:COMPLETED')::uuid, 'data_request_status', 'COMPLETED', 'Completed', 3, true, '{}'::jsonb),
    (md5('m1:data_request_status:REFUSED')::uuid, 'data_request_status', 'REFUSED', 'Refused', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:disposition_code:DELETE')::uuid, 'disposition_code', 'DELETE', 'Delete', 1, true, '{}'::jsonb),
    (md5('m1:disposition_code:ANONYMISE')::uuid, 'disposition_code', 'ANONYMISE', 'Anonymise', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:disposition_task_status:SCHEDULED')::uuid, 'disposition_task_status', 'SCHEDULED', 'Scheduled', 1, true, '{}'::jsonb),
    (md5('m1:disposition_task_status:COMPLETED')::uuid, 'disposition_task_status', 'COMPLETED', 'Completed', 2, true, '{}'::jsonb),
    (md5('m1:disposition_task_status:FAILED')::uuid, 'disposition_task_status', 'FAILED', 'Failed', 3, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:vendor_kind:PROCESSOR')::uuid, 'vendor_kind', 'PROCESSOR', 'Processor', 1, true, '{}'::jsonb),
    (md5('m1:vendor_kind:SUPPLIER')::uuid, 'vendor_kind', 'SUPPLIER', 'Supplier', 2, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:vendor_register_status:PROPOSED')::uuid, 'vendor_register_status', 'PROPOSED', 'Proposed', 1, true, '{}'::jsonb),
    (md5('m1:vendor_register_status:APPROVED')::uuid, 'vendor_register_status', 'APPROVED', 'Approved', 2, true, '{}'::jsonb),
    (md5('m1:vendor_register_status:UNDER_REVIEW')::uuid, 'vendor_register_status', 'UNDER_REVIEW', 'Under review', 3, true, '{}'::jsonb),
    (md5('m1:vendor_register_status:WITHDRAWN')::uuid, 'vendor_register_status', 'WITHDRAWN', 'Withdrawn', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('m1:capability_status:PLANNED')::uuid, 'capability_status', 'PLANNED', 'Planned', 1, true, '{}'::jsonb),
    (md5('m1:capability_status:BUILDING')::uuid, 'capability_status', 'BUILDING', 'Building', 2, true, '{}'::jsonb),
    (md5('m1:capability_status:VERIFIED')::uuid, 'capability_status', 'VERIFIED', 'Verified', 3, true, '{}'::jsonb),
    (md5('m1:capability_status:WITHDRAWN')::uuid, 'capability_status', 'WITHDRAWN', 'Withdrawn', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

COMMENT ON TABLE incidents IS 'domain: 11 Incident reports (also 64 Security incidents); class: internal; stateful: yes';
COMMENT ON COLUMN incidents.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN incidents.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN incidents.incident_type_code IS 'Code from the type_definition domain for incident type';
COMMENT ON COLUMN incidents.severity_code IS 'Code from the type_definition domain for severity';
COMMENT ON COLUMN incidents.application_id IS 'Reference to application';
COMMENT ON COLUMN incidents.title IS 'Title';
COMMENT ON COLUMN incidents.description IS 'Description';
COMMENT ON COLUMN incidents.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN incidents.detected_at IS 'Time: detected';
COMMENT ON COLUMN incidents.reported_by_user_id IS 'User: reported by';
COMMENT ON COLUMN incidents.created_at IS 'When the row was created';
COMMENT ON COLUMN incidents.updated_at IS 'When the row last changed';
COMMENT ON COLUMN incidents.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE incident_status_log IS 'domain: 11 Incident reports (also 64 Security incidents); class: audit; stateful: event';
COMMENT ON COLUMN incident_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN incident_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN incident_status_log.incident_id IS 'Reference to incident';
COMMENT ON COLUMN incident_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN incident_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN incident_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN incident_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN incident_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE incident_timeline_events IS 'domain: 11 Incident reports (also 64 Security incidents); class: internal; stateful: event';
COMMENT ON COLUMN incident_timeline_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN incident_timeline_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN incident_timeline_events.incident_id IS 'Reference to incident';
COMMENT ON COLUMN incident_timeline_events.event_type_code IS 'Code from the type_definition domain for event type';
COMMENT ON COLUMN incident_timeline_events.note IS 'Note';
COMMENT ON COLUMN incident_timeline_events.actor_user_id IS 'User: actor';
COMMENT ON COLUMN incident_timeline_events.created_at IS 'When the row was created';
COMMENT ON TABLE data_requests IS 'domain: 65 Data requests and deletion workflow; class: internal; stateful: yes';
COMMENT ON COLUMN data_requests.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN data_requests.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN data_requests.request_type_code IS 'Code from the type_definition domain for request type';
COMMENT ON COLUMN data_requests.subject_ref_hash IS 'Hash of subject ref; the value itself is not stored';
COMMENT ON COLUMN data_requests.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN data_requests.due_at IS 'Time: due';
COMMENT ON COLUMN data_requests.completed_at IS 'Time: completed';
COMMENT ON COLUMN data_requests.handled_by_user_id IS 'User: handled by';
COMMENT ON COLUMN data_requests.created_at IS 'When the row was created';
COMMENT ON COLUMN data_requests.updated_at IS 'When the row last changed';
COMMENT ON COLUMN data_requests.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE data_request_status_log IS 'domain: 65 Data requests and deletion workflow; class: audit; stateful: event';
COMMENT ON COLUMN data_request_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN data_request_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN data_request_status_log.data_request_id IS 'Reference to data request';
COMMENT ON COLUMN data_request_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN data_request_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN data_request_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN data_request_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN data_request_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE disposition_tasks IS 'domain: 65 Data requests and deletion workflow; class: internal; stateful: yes';
COMMENT ON COLUMN disposition_tasks.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN disposition_tasks.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN disposition_tasks.subject_type_code IS 'Code from the type_definition domain for subject type';
COMMENT ON COLUMN disposition_tasks.subject_id IS 'Reference to subject';
COMMENT ON COLUMN disposition_tasks.disposition_code IS 'Code from the type_definition domain for disposition';
COMMENT ON COLUMN disposition_tasks.due_at IS 'Time: due';
COMMENT ON COLUMN disposition_tasks.completed_at IS 'Time: completed';
COMMENT ON COLUMN disposition_tasks.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN disposition_tasks.created_at IS 'When the row was created';
COMMENT ON COLUMN disposition_tasks.updated_at IS 'When the row last changed';
COMMENT ON COLUMN disposition_tasks.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE disposition_task_status_log IS 'domain: 65 Data requests and deletion workflow; class: audit; stateful: event';
COMMENT ON COLUMN disposition_task_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN disposition_task_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN disposition_task_status_log.disposition_task_id IS 'Reference to disposition task';
COMMENT ON COLUMN disposition_task_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN disposition_task_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN disposition_task_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN disposition_task_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN disposition_task_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE deletion_tombstone_events IS 'domain: 65 Data requests and deletion workflow; class: internal; stateful: event';
COMMENT ON COLUMN deletion_tombstone_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN deletion_tombstone_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN deletion_tombstone_events.disposition_task_id IS 'Reference to disposition task';
COMMENT ON COLUMN deletion_tombstone_events.subject_type_code IS 'Code from the type_definition domain for subject type';
COMMENT ON COLUMN deletion_tombstone_events.subject_hash IS 'Hash of subject; the value itself is not stored';
COMMENT ON COLUMN deletion_tombstone_events.created_at IS 'When the row was created';
COMMENT ON TABLE vendor_register_entries IS 'domain: 66 Vendor register (also 65 Processor register); class: internal; stateful: yes';
COMMENT ON COLUMN vendor_register_entries.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN vendor_register_entries.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN vendor_register_entries.vendor_kind_code IS 'Code from the type_definition domain for vendor kind';
COMMENT ON COLUMN vendor_register_entries.name IS 'Name';
COMMENT ON COLUMN vendor_register_entries.purpose IS 'Purpose';
COMMENT ON COLUMN vendor_register_entries.data_categories IS 'Data categories';
COMMENT ON COLUMN vendor_register_entries.contract_ref IS 'Contract ref';
COMMENT ON COLUMN vendor_register_entries.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN vendor_register_entries.review_due_at IS 'Time: review due';
COMMENT ON COLUMN vendor_register_entries.created_at IS 'When the row was created';
COMMENT ON COLUMN vendor_register_entries.updated_at IS 'When the row last changed';
COMMENT ON COLUMN vendor_register_entries.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE vendor_register_entry_status_log IS 'domain: 66 Vendor register (also 65 Processor register); class: audit; stateful: event';
COMMENT ON COLUMN vendor_register_entry_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN vendor_register_entry_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN vendor_register_entry_status_log.vendor_register_entry_id IS 'Reference to vendor register entry';
COMMENT ON COLUMN vendor_register_entry_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN vendor_register_entry_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN vendor_register_entry_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN vendor_register_entry_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN vendor_register_entry_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE capability_register_entries IS 'domain: 68 Capability register; class: internal; stateful: yes';
COMMENT ON COLUMN capability_register_entries.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN capability_register_entries.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN capability_register_entries.code IS 'Code';
COMMENT ON COLUMN capability_register_entries.capability_sentence IS 'Capability sentence';
COMMENT ON COLUMN capability_register_entries.owning_service IS 'Owning service';
COMMENT ON COLUMN capability_register_entries.status IS 'Current status code; allowed values and transitions are type_definition rows';
COMMENT ON COLUMN capability_register_entries.evidence_item_id IS 'Reference to evidence item';
COMMENT ON COLUMN capability_register_entries.created_at IS 'When the row was created';
COMMENT ON COLUMN capability_register_entries.updated_at IS 'When the row last changed';
COMMENT ON COLUMN capability_register_entries.deleted_at IS 'When the row was soft deleted; null while active';
COMMENT ON TABLE capability_register_entry_status_log IS 'domain: 68 Capability register; class: audit; stateful: event';
COMMENT ON COLUMN capability_register_entry_status_log.status_log_id IS 'Primary key of the log row';
COMMENT ON COLUMN capability_register_entry_status_log.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN capability_register_entry_status_log.capability_register_entry_id IS 'Reference to capability register entry';
COMMENT ON COLUMN capability_register_entry_status_log.old_status IS 'Status before the change';
COMMENT ON COLUMN capability_register_entry_status_log.new_status IS 'Status after the change';
COMMENT ON COLUMN capability_register_entry_status_log.reason IS 'Reason given for the change';
COMMENT ON COLUMN capability_register_entry_status_log.changed_by_user_id IS 'User who made the change';
COMMENT ON COLUMN capability_register_entry_status_log.changed_at IS 'When the change was made';
COMMENT ON TABLE audit_chain_anchor_events IS 'domain: 62 Audit events; class: audit; stateful: event';
COMMENT ON COLUMN audit_chain_anchor_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN audit_chain_anchor_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN audit_chain_anchor_events.head_event_id IS 'Reference to head event';
COMMENT ON COLUMN audit_chain_anchor_events.head_signature IS 'Head signature';
COMMENT ON COLUMN audit_chain_anchor_events.anchored_by_user_id IS 'User: anchored by';
COMMENT ON COLUMN audit_chain_anchor_events.created_at IS 'When the row was created';
COMMENT ON TABLE workspace_reset_events IS 'domain: 57 Workspace lifecycle; class: internal; stateful: event';
COMMENT ON COLUMN workspace_reset_events.id IS 'Primary key, generated by the application';
COMMENT ON COLUMN workspace_reset_events.org_id IS 'Owning tenant organisation';
COMMENT ON COLUMN workspace_reset_events.workspace_id IS 'Reference to workspace';
COMMENT ON COLUMN workspace_reset_events.reason IS 'Reason given for the change';
COMMENT ON COLUMN workspace_reset_events.requested_by_user_id IS 'User: requested by';
COMMENT ON COLUMN workspace_reset_events.created_at IS 'When the row was created';
