-- 0073_evaluation_invites.sql
-- W152/X158 — host-bank-initiated vendor evaluation invites: accept/decline/cancel.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0202-4000-8000-000000000001', 'evaluation_invite_status', 'INVITED', 'Invited', 1, true),
    ('b0000001-0202-4000-8000-000000000002', 'evaluation_invite_status', 'ACCEPTED', 'Accepted', 2, true),
    ('b0000001-0202-4000-8000-000000000003', 'evaluation_invite_status', 'DECLINED', 'Declined', 3, true),
    ('b0000001-0202-4000-8000-000000000004', 'evaluation_invite_status', 'CANCELLED', 'Cancelled', 4, true),
    ('b0000001-0202-4000-8000-000000000005', 'evaluation_invite_status', 'COMPLETED', 'Completed', 5, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

CREATE TABLE IF NOT EXISTS evaluation_invites (
    id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    listing_id VARCHAR(36) NOT NULL REFERENCES marketplace_listings(id),
    vendor_org_id VARCHAR(36) NOT NULL,
    host_org_id VARCHAR(36) NOT NULL,
    workspace_id VARCHAR(36),
    status VARCHAR(32) NOT NULL DEFAULT 'INVITED',
    invite_message TEXT,
    decline_reason TEXT,
    cancel_reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_evaluation_invites_org
    ON evaluation_invites (org_id, status) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_evaluation_invites_listing
    ON evaluation_invites (listing_id) WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_evaluation_invites_vendor_org
    ON evaluation_invites (vendor_org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS evaluation_invite_status_log (
    status_log_id VARCHAR(36) PRIMARY KEY,
    org_id VARCHAR(36) NOT NULL,
    invite_id VARCHAR(36) NOT NULL REFERENCES evaluation_invites(id),
    old_status VARCHAR(32),
    new_status VARCHAR(32) NOT NULL,
    reason TEXT,
    changed_by_user_id VARCHAR(36),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
