-- 0001_type_definition.sql — Wiebe config catalogue (Phase 0a)

CREATE TABLE IF NOT EXISTS type_definition (
    id VARCHAR(36) PRIMARY KEY,
    domain VARCHAR(64) NOT NULL,
    code VARCHAR(64) NOT NULL,
    label VARCHAR(200) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active BOOLEAN NOT NULL DEFAULT true,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_type_definition_domain_code UNIQUE (domain, code)
);

CREATE INDEX IF NOT EXISTS idx_type_definition_domain
    ON type_definition (domain, active, sort_order);

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000001-0001-4000-8000-000000000001', 'organization_type', 'PLATFORM_OPERATOR', 'Platform operator', 1, true),
    ('b0000001-0001-4000-8000-000000000002', 'organization_type', 'HOST_BANK', 'Host bank', 2, true),
    ('b0000001-0001-4000-8000-000000000003', 'organization_type', 'FINTECH', 'Fintech', 3, true),
    ('b0000001-0001-4000-8000-000000000004', 'organization_type', 'REGULATOR', 'Regulator', 4, true),
    ('b0000001-0001-4000-8000-000000000005', 'organization_type', 'VENDOR', 'Vendor', 5, true),

    ('b0000001-0002-4000-8000-000000000001', 'organization_status', 'ACTIVE', 'Active', 1, true),
    ('b0000001-0002-4000-8000-000000000002', 'organization_status', 'SUSPENDED', 'Suspended', 2, true),
    ('b0000001-0002-4000-8000-000000000003', 'organization_status', 'CLOSED', 'Closed', 3, true),

    ('b0000001-0003-4000-8000-000000000001', 'organization_member_role', 'OWNER', 'Owner', 1, true),
    ('b0000001-0003-4000-8000-000000000002', 'organization_member_role', 'MEMBER', 'Member', 2, true),
    ('b0000001-0003-4000-8000-000000000003', 'organization_member_role', 'ADMIN', 'Admin', 3, true),

    ('b0000001-0004-4000-8000-000000000001', 'user_role', 'PLATFORM_ADMIN', 'Platform admin', 1, true),
    ('b0000001-0004-4000-8000-000000000002', 'user_role', 'BANK_OPS', 'Bank operations', 2, true),
    ('b0000001-0004-4000-8000-000000000003', 'user_role', 'FINTECH_USER', 'Fintech user', 3, true),
    ('b0000001-0004-4000-8000-000000000004', 'user_role', 'REGULATOR', 'Regulator', 4, true),
    ('b0000001-0004-4000-8000-000000000005', 'user_role', 'VENDOR', 'Vendor', 5, true),

    ('b0000001-0005-4000-8000-000000000001', 'sandbox_track', 'NOTIFICATION', 'Notification track', 1, true),
    ('b0000001-0005-4000-8000-000000000002', 'sandbox_track', 'FULL', 'Full sandbox track', 2, true),

    ('b0000001-0006-4000-8000-000000000001', 'sandbox_application_status', 'DRAFT', 'Draft', 1, true),
    ('b0000001-0006-4000-8000-000000000002', 'sandbox_application_status', 'SUBMITTED', 'Submitted', 2, true),
    ('b0000001-0006-4000-8000-000000000003', 'sandbox_application_status', 'UNDER_REVIEW', 'Under review', 3, true),
    ('b0000001-0006-4000-8000-000000000004', 'sandbox_application_status', 'SELECTED', 'Selected', 4, true),
    ('b0000001-0006-4000-8000-000000000005', 'sandbox_application_status', 'AGREEMENT', 'Agreement', 5, true),
    ('b0000001-0006-4000-8000-000000000006', 'sandbox_application_status', 'TESTING', 'Testing', 6, true),
    ('b0000001-0006-4000-8000-000000000007', 'sandbox_application_status', 'REPORTING', 'Reporting', 7, true),
    ('b0000001-0006-4000-8000-000000000008', 'sandbox_application_status', 'EXITED', 'Exited', 8, true),
    ('b0000001-0006-4000-8000-000000000009', 'sandbox_application_status', 'REJECTED', 'Rejected', 9, true),
    ('b0000001-0006-4000-8000-00000000000a', 'sandbox_application_status', 'WITHDRAWN', 'Withdrawn', 10, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label,
    sort_order = EXCLUDED.sort_order,
    active = EXCLUDED.active;
