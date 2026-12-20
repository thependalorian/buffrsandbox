-- Marketplace compliance apps: third-party compliance applications listed in the marketplace.
-- Sandbox only: synthetic data, no connection to real marketplaces.
-- Rollback: drop the tables created here in reverse order, then delete the type_definition rows whose id starts md5('0248:...').

CREATE TABLE marketplace_compliance_apps (
    id                      UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    listing_id              UUID REFERENCES marketplace_listings (id),
    compliance_domain_code  VARCHAR(64) NOT NULL,
    status                  VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
    metadata                JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
    deleted_at              TIMESTAMPTZ
);
CREATE INDEX idx_marketplace_compliance_apps_org_status ON marketplace_compliance_apps (org_id, status) WHERE deleted_at IS NULL;

CREATE TABLE marketplace_compliance_app_status_log (
    status_log_id           UUID PRIMARY KEY,
    org_id                  UUID NOT NULL REFERENCES organizations (org_id),
    marketplace_compliance_app_id UUID NOT NULL REFERENCES marketplace_compliance_apps (id),
    old_status              VARCHAR(50),
    new_status              VARCHAR(50) NOT NULL,
    reason                  TEXT,
    changed_by_user_id      UUID REFERENCES users (id),
    changed_at              TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_marketplace_compliance_app_status_log_org_parent ON marketplace_compliance_app_status_log (org_id, marketplace_compliance_app_id, changed_at);

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0248:compliance_app_status:DRAFT')::uuid, 'compliance_app_status', 'DRAFT', 'Draft', 1, true, '{"next":["ACTIVE","RETIRED"]}'::jsonb),
    (md5('0248:compliance_app_status:ACTIVE')::uuid, 'compliance_app_status', 'ACTIVE', 'Active', 2, true, '{"next":["RETIRED"]}'::jsonb),
    (md5('0248:compliance_app_status:RETIRED')::uuid, 'compliance_app_status', 'RETIRED', 'Retired', 3, true, '{"next":[]}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
    (md5('0248:compliance_domain:REGULATORY_REPORTING')::uuid, 'compliance_domain', 'REGULATORY_REPORTING', 'Regulatory reporting', 1, true, '{}'::jsonb),
    (md5('0248:compliance_domain:AML')::uuid, 'compliance_domain', 'AML', 'Anti-money laundering', 2, true, '{}'::jsonb),
    (md5('0248:compliance_domain:KYC')::uuid, 'compliance_domain', 'KYC', 'Know your customer', 3, true, '{}'::jsonb),
    (md5('0248:compliance_domain:TAX')::uuid, 'compliance_domain', 'TAX', 'Tax', 4, true, '{}'::jsonb)
ON CONFLICT (domain, code) DO NOTHING;
