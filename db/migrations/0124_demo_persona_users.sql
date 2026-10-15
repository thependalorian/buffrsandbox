-- 0124_demo_persona_users.sql
-- The console's demo personas send an identity in headers (header-trust demo mode only). Actor columns now reference users, and keys are UUIDs,
-- so each persona needs a real user row or its writes fail. Four fixed users, members of the platform operator organisation, with a password
-- hash that matches no password: they exist for the demo headers and cannot sign in.
-- Rollback: DELETE the four users and their memberships.
INSERT INTO users (id, email, display_name, role, mfa_enabled) VALUES
    ('a0000000-0000-4000-8000-000000000202', 'demo-innovator@sandbox.invalid', 'Demo innovator', 'INNOVATOR_USER', false),
    ('a0000000-0000-4000-8000-000000000203', 'demo-bank@sandbox.invalid', 'Demo bank operations', 'HOST_OPS', false),
    ('a0000000-0000-4000-8000-000000000204', 'demo-regulator@sandbox.invalid', 'Demo regulator', 'REGULATOR', false),
    ('a0000000-0000-4000-8000-000000000205', 'demo-vendor@sandbox.invalid', 'Demo vendor', 'VENDOR', false)
ON CONFLICT (id) DO NOTHING;
INSERT INTO organization_members (org_id, user_id, member_role) VALUES
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000202', 'MEMBER'),
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000203', 'MEMBER'),
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000204', 'MEMBER'),
    ('a0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000205', 'MEMBER')
ON CONFLICT (org_id, user_id) DO NOTHING;
