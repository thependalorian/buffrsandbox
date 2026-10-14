-- 0087_innovator_organization_type.sql
-- Fintechs, third party providers and other firms testing in the sandbox are one kind of
-- participant: the innovator. Adds the INNOVATOR codes, moves existing rows, retires the
-- FINTECH codes. Retired codes stay as inactive rows so history keeps its label.

INSERT INTO type_definition (id, domain, code, label, sort_order, active) VALUES
    ('b0000087-0001-4000-8000-000000000001', 'organization_type', 'INNOVATOR', 'Innovator', 3, true),
    ('b0000087-0004-4000-8000-000000000001', 'user_role', 'INNOVATOR_USER', 'Innovator user', 3, true)
ON CONFLICT (domain, code) DO UPDATE SET label = EXCLUDED.label, active = true;

UPDATE type_definition SET active = false
WHERE (domain = 'organization_type' AND code = 'FINTECH')
   OR (domain = 'user_role' AND code = 'FINTECH_USER');

UPDATE organizations SET org_type = 'INNOVATOR' WHERE org_type = 'FINTECH';
UPDATE users SET role = 'INNOVATOR_USER' WHERE role = 'FINTECH_USER';
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'INNOVATOR_USER';
