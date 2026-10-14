-- 0089_mfa_factors.sql
-- Real multi-factor authentication for privileged roles: TOTP factors (secret encrypted by the
-- application), a status log, the session's last MFA verification time, and policy rows.
-- Additive. A privileged session without mfa_verified_at is refused at session verification.

ALTER TABLE sessions ADD COLUMN IF NOT EXISTS mfa_verified_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS user_mfa_factors (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id),
    factor_type VARCHAR(32) NOT NULL DEFAULT 'TOTP',
    secret_ciphertext TEXT NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'PENDING',
    last_used_step BIGINT,
    failed_attempts INT NOT NULL DEFAULT 0,
    locked_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_user_mfa_factors_user
    ON user_mfa_factors (org_id, user_id) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS user_mfa_factor_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    factor_id VARCHAR(36) NOT NULL REFERENCES user_mfa_factors(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36) REFERENCES users(id),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_mfa_factor_status_log
    ON user_mfa_factor_status_log (org_id, factor_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    ('b0000089-0001-4000-8000-000000000001', 'mfa_factor_type', 'TOTP', 'Time-based one-time password', 1, true, '{}'::jsonb),
    ('b0000089-0002-4000-8000-000000000001', 'mfa_factor_status', 'PENDING', 'Enrolled, not yet verified', 1, true, '{}'::jsonb),
    ('b0000089-0002-4000-8000-000000000002', 'mfa_factor_status', 'ACTIVE', 'Verified and in use', 2, true, '{}'::jsonb),
    ('b0000089-0002-4000-8000-000000000003', 'mfa_factor_status', 'REVOKED', 'No longer accepted', 3, true, '{}'::jsonb),
    ('b0000089-0003-4000-8000-000000000001', 'mfa_policy', 'STEP_UP_WINDOW_MINUTES', 'Minutes an MFA verification satisfies step-up', 1, true, '{"value": 15}'::jsonb),
    ('b0000089-0003-4000-8000-000000000002', 'mfa_policy', 'MAX_FAILED_ATTEMPTS', 'Failed codes before a factor locks', 2, true, '{"value": 5}'::jsonb),
    ('b0000089-0003-4000-8000-000000000003', 'mfa_policy', 'LOCKOUT_MINUTES', 'Minutes a locked factor refuses codes', 3, true, '{"value": 15}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
