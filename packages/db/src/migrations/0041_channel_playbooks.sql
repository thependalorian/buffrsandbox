-- 0041_channel_playbooks.sql
-- B8 masterclass §§80–84, 119 — channel playbooks (USSD / agent / mobile / web).
-- Owned by channel-service (channel_*). Same policy intent as PIS; distinct interaction
-- lifecycle — do NOT fold USSD/agent into pis-service.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000001-0074-4000-8000-000000000001', 'channel_session_status', 'OPEN', 'Session open', 1, true, '{"masterclass":"§80"}'::jsonb),
    ('b0000001-0074-4000-8000-000000000002', 'channel_session_status', 'AWAITING_CONFIRM', 'Awaiting user/agent confirm', 2, true, '{}'::jsonb),
    ('b0000001-0074-4000-8000-000000000003', 'channel_session_status', 'COMPLETED', 'Completed', 3, true, '{}'::jsonb),
    ('b0000001-0074-4000-8000-000000000004', 'channel_session_status', 'TIMED_OUT', 'Session timed out (USSD-prone)', 4, true, '{"masterclass":"§83"}'::jsonb),
    ('b0000001-0074-4000-8000-000000000005', 'channel_session_status', 'ABANDONED', 'Abandoned / cancelled', 5, true, '{}'::jsonb),
    ('b0000001-0074-4000-8000-000000000006', 'channel_session_status', 'FAILED', 'Failed control check', 6, true, '{}'::jsonb),
    ('b0000001-0075-4000-8000-000000000001', 'channel_step_kind', 'MENU', 'Menu / choice', 1, true, '{}'::jsonb),
    ('b0000001-0075-4000-8000-000000000002', 'channel_step_kind', 'AMOUNT_ENTRY', 'Amount entry', 2, true, '{}'::jsonb),
    ('b0000001-0075-4000-8000-000000000003', 'channel_step_kind', 'PAYEE_ENTRY', 'Payee / alias entry', 3, true, '{}'::jsonb),
    ('b0000001-0075-4000-8000-000000000004', 'channel_step_kind', 'FEE_PRESENT', 'Fee / quote present', 4, true, '{"masterclass":"§58"}'::jsonb),
    ('b0000001-0075-4000-8000-000000000005', 'channel_step_kind', 'CONFIRM', 'Confirm action', 5, true, '{}'::jsonb),
    ('b0000001-0075-4000-8000-000000000006', 'channel_step_kind', 'STEP_UP', 'Channel-compatible step-up', 6, true, '{}'::jsonb),
    ('b0000001-0075-4000-8000-000000000007', 'channel_step_kind', 'AGENT_ATTR', 'Agent identity attribution', 7, true, '{"masterclass":"§84"}'::jsonb),
    ('b0000001-0075-4000-8000-000000000008', 'channel_step_kind', 'DUAL_CONFIRM', 'Customer dual confirmation', 8, true, '{"masterclass":"§84"}'::jsonb),
    ('b0000001-0075-4000-8000-000000000009', 'channel_step_kind', 'STATUS_REF', 'Reference code for support', 9, true, '{"masterclass":"§83"}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active, metadata = EXCLUDED.metadata;

CREATE TABLE IF NOT EXISTS channel_sessions (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    channel_code VARCHAR(32) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    customer_ref VARCHAR(128),
    agent_ref VARCHAR(128),
    terminal_ref VARCHAR(128),
    quote_id VARCHAR(36),
    payment_order_id VARCHAR(36),
    policy_version VARCHAR(64) NOT NULL DEFAULT '2026.08.1',
    reference_code VARCHAR(32) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_channel_sessions_org_status
    ON channel_sessions (org_id, status, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_channel_sessions_org_ref
    ON channel_sessions (org_id, reference_code) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS channel_session_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL REFERENCES channel_sessions(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only playbook steps (no updated_at)
CREATE TABLE IF NOT EXISTS channel_session_steps (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    session_id VARCHAR(36) NOT NULL REFERENCES channel_sessions(id),
    step_kind_code VARCHAR(32) NOT NULL,
    prompt_summary TEXT,
    user_input_summary TEXT,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_channel_session_steps_org_session
    ON channel_session_steps (org_id, session_id, created_at);
