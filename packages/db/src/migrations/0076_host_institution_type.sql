-- 0076_host_institution_type.sql
-- Buffr Sandbox can host non-bank institutions (MNOs, payment service
-- providers, microfinance institutions, e-money issuers) that offer
-- overlapping services to the banks already seeded here -- "host bank" was
-- never structurally accurate, it just happened to be true of the first 5
-- seeded orgs. Two changes:
--   1. organization_type HOST_BANK -> HOST (data update against the
--      type_definition config table -- not a schema change, per this
--      repo's own Wiebe rule that adding/renaming a type_code is an INSERT,
--      not a migration requiring a new column or constraint).
--   2. A real institution_type domain on `institutions`, replacing the
--      is_postal_bank boolean -- a boolean standing in for "which category
--      is this" is exactly the disguised-enum pattern Wiebe rules forbid.
--      PSD-4/PSD-9/PSD-11-style supervision differences by institution type
--      are RegLens/regulator-review's job, not this column's -- this column
--      only needs to classify, not encode regulatory logic.

-- 1. organization_type: HOST_BANK -> HOST
UPDATE type_definition SET code = 'HOST', label = 'Host'
WHERE domain = 'organization_type' AND code = 'HOST_BANK';

UPDATE organizations SET org_type = 'HOST' WHERE org_type = 'HOST_BANK';

-- 2. user_role: BANK_OPS -> HOST_OPS (kept aligned with the org rename --
-- "host operations" for a role that now covers any host institution's ops
-- team, not just a bank's).
UPDATE type_definition SET code = 'HOST_OPS', label = 'Host operations'
WHERE domain = 'user_role' AND code = 'BANK_OPS';

-- 3. New institution_type domain
INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('e0000076-4000-4000-8000-000000000001', 'institution_type', 'BANK', 'Commercial bank', 1, true),
    ('e0000076-4000-4000-8000-000000000002', 'institution_type', 'POSTAL_BANK', 'Postal bank', 2, true),
    ('e0000076-4000-4000-8000-000000000003', 'institution_type', 'MNO', 'Mobile network operator', 3, true),
    ('e0000076-4000-4000-8000-000000000004', 'institution_type', 'PSP', 'Payment service provider', 4, true),
    ('e0000076-4000-4000-8000-000000000005', 'institution_type', 'MFI', 'Microfinance institution', 5, true),
    ('e0000076-4000-4000-8000-000000000006', 'institution_type', 'EMI', 'E-money issuer', 6, true)
ON CONFLICT (domain, code) DO UPDATE SET
    label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active;

-- 4. institutions.institution_type -- backfill from is_postal_bank, then
-- drop the boolean now a real type code carries the same information plus
-- room to grow.
ALTER TABLE institutions ADD COLUMN IF NOT EXISTS institution_type VARCHAR(32) NOT NULL DEFAULT 'BANK';
UPDATE institutions SET institution_type = 'POSTAL_BANK' WHERE is_postal_bank = true;
ALTER TABLE institutions DROP COLUMN IF EXISTS is_postal_bank;
