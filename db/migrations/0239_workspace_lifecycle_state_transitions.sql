-- 0239_workspace_lifecycle_state_transitions.sql
-- Work order (DEC-35 / W19) section 10.3 granular states + allowed transitions.
-- Mirrors packages/contracts WORKLOAD_STATE_TO_WORKSPACE_STATUS.

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata) VALUES
  ('c0000039-0001-4000-8000-000000000001', 'workspace_lifecycle_state', 'REQUESTED',     'Requested',     1,  true, '{"next":["VALIDATING"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000002', 'workspace_lifecycle_state', 'VALIDATING',    'Validating',    2,  true, '{"next":["QUEUED","FAILED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000003', 'workspace_lifecycle_state', 'QUEUED',        'Queued',        3,  true, '{"next":["PROVISIONING","FAILED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000004', 'workspace_lifecycle_state', 'PROVISIONING',  'Provisioning',  4,  true, '{"next":["STARTING","FAILED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000005', 'workspace_lifecycle_state', 'STARTING',      'Starting',      5,  true, '{"next":["RUNNING","FAILED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000006', 'workspace_lifecycle_state', 'RUNNING',       'Running',       6,  true, '{"next":["STOPPING","TERMINATED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000007', 'workspace_lifecycle_state', 'STOPPING',      'Stopping',      7,  true, '{"next":["TERMINATED","FAILED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000008', 'workspace_lifecycle_state', 'TERMINATED',    'Terminated',    8,  true, '{"next":[]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000009', 'workspace_lifecycle_state', 'FAILED',        'Failed',        9,  true, '{"next":["QUEUED","TERMINATED"]}'::jsonb),
  ('c0000039-0001-4000-8000-000000000010', 'workspace_lifecycle_state', 'EXPIRED',       'Expired',      10,  true, '{"next":["TERMINATED"]}'::jsonb)
ON CONFLICT (domain, code) DO UPDATE SET
  label = EXCLUDED.label, sort_order = EXCLUDED.sort_order, active = EXCLUDED.active,
  metadata = EXCLUDED.metadata, updated_at = now();