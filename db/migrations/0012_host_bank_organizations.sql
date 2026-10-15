-- 0012_host_bank_organizations.sql (Phase 2 follow-up)
-- The Namibia institution pack (0004) seeded five banks into `institutions`, but no
-- corresponding `organizations` rows existed — so "any HOST_BANK org can own an
-- application" was true in schema only, with a single-tenant reality (everything
-- ran under PLATFORM_OPERATOR_ORG_ID). This seeds a real organization per bank so
-- multi-tenant ownership (sandbox applications, marketplace listings, and other org-owned records)
-- is actually exercised, not just theoretically supported.

INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator, metadata) VALUES
    ('a0000000-0000-4000-8000-000000000010', 'First National Bank Namibia', 'fnb-na', 'HOST_BANK', 'ACTIVE', false, '{"institution_code":"FNB"}'::jsonb),
    ('a0000000-0000-4000-8000-000000000011', 'Standard Bank Namibia', 'standard-bank-na', 'HOST_BANK', 'ACTIVE', false, '{"institution_code":"SB"}'::jsonb),
    ('a0000000-0000-4000-8000-000000000012', 'Bank Windhoek', 'bank-windhoek', 'HOST_BANK', 'ACTIVE', false, '{"institution_code":"BW"}'::jsonb),
    ('a0000000-0000-4000-8000-000000000013', 'Nedbank Namibia', 'nedbank-na', 'HOST_BANK', 'ACTIVE', false, '{"institution_code":"NED"}'::jsonb),
    ('a0000000-0000-4000-8000-000000000014', 'NamPost', 'nampost-bank', 'HOST_BANK', 'ACTIVE', false, '{"institution_code":"NAMPOST"}'::jsonb)
ON CONFLICT (org_id) DO NOTHING;

INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason, changed_at) VALUES
    ('a0000000-0000-4000-8000-000000000110', 'a0000000-0000-4000-8000-000000000010', NULL, 'ACTIVE', 'bootstrap: institution pack host bank', now()),
    ('a0000000-0000-4000-8000-000000000111', 'a0000000-0000-4000-8000-000000000011', NULL, 'ACTIVE', 'bootstrap: institution pack host bank', now()),
    ('a0000000-0000-4000-8000-000000000112', 'a0000000-0000-4000-8000-000000000012', NULL, 'ACTIVE', 'bootstrap: institution pack host bank', now()),
    ('a0000000-0000-4000-8000-000000000113', 'a0000000-0000-4000-8000-000000000013', NULL, 'ACTIVE', 'bootstrap: institution pack host bank', now()),
    ('a0000000-0000-4000-8000-000000000114', 'a0000000-0000-4000-8000-000000000014', NULL, 'ACTIVE', 'bootstrap: institution pack host bank', now())
ON CONFLICT (status_log_id) DO NOTHING;
