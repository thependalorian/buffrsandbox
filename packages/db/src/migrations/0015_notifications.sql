-- 0015_notifications.sql (notification-service — no prior schema existed for this service)

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0024-4000-8000-000000000001', 'notification_channel', 'EMAIL', 'Email', 1, true),
    ('b0000001-0024-4000-8000-000000000002', 'notification_channel', 'SMS', 'SMS', 2, true),
    ('b0000001-0024-4000-8000-000000000003', 'notification_channel', 'WEBHOOK', 'Webhook', 3, true),
    ('b0000001-0025-4000-8000-000000000001', 'notification_status', 'QUEUED', 'Queued', 1, true),
    ('b0000001-0025-4000-8000-000000000002', 'notification_status', 'SENT', 'Sent', 2, true),
    ('b0000001-0025-4000-8000-000000000003', 'notification_status', 'FAILED', 'Failed', 3, true),
    ('b0000001-0026-4000-8000-000000000001', 'notification_template', 'sla_reminder', 'SLA reminder', 1, true),
    ('b0000001-0026-4000-8000-000000000002', 'notification_template', 'breach_alert', 'Breach alert', 2, true),
    ('b0000001-0026-4000-8000-000000000003', 'notification_template', 'exit_certificate_ready', 'Exit certificate ready', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS notifications (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    channel VARCHAR(32) NOT NULL,
    template_code VARCHAR(64) NOT NULL,
    to_address VARCHAR(320) NOT NULL,
    subject VARCHAR(300),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
    sent_at TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_notifications_org
    ON notifications (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS notification_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    notification_id VARCHAR(36) NOT NULL REFERENCES notifications(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
