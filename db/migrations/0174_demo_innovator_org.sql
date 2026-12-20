-- Demo innovator organisation for the console INNOVATOR persona (G-056 UI).
-- The persona previously acted as a MEMBER of the platform operator org, which
-- cannot hold an innovator_profile (org_type must be INNOVATOR). Seeds one org
-- and makes the demo innovator its OWNER.
-- Rollback: soft-delete the membership and organisation; leave the user row.

INSERT INTO organizations (org_id, name, slug, org_type, status, is_operator)
VALUES (
  'a0000000-0000-4000-8000-000000000210',
  'Demo Innovator',
  'demo-innovator',
  'INNOVATOR',
  'ACTIVE',
  false
)
ON CONFLICT (org_id) DO NOTHING;

INSERT INTO organization_status_log (status_log_id, org_id, old_status, new_status, reason)
VALUES (
  'a0000000-0000-4000-8000-000000000211',
  'a0000000-0000-4000-8000-000000000210',
  NULL,
  'ACTIVE',
  'demo innovator org for console persona'
)
ON CONFLICT (status_log_id) DO NOTHING;

INSERT INTO organization_members (org_id, user_id, member_role)
VALUES (
  'a0000000-0000-4000-8000-000000000210',
  'a0000000-0000-4000-8000-000000000202',
  'OWNER'
)
ON CONFLICT (org_id, user_id) DO UPDATE SET member_role = 'OWNER', deleted_at = NULL;
