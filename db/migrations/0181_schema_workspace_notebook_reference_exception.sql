-- Registers workspaces.notebook_container_id (added in 0175) as an external reference, the same
-- class as workspaces.container_id in 0092: the identifier is issued by the container runtime, not by this database.
-- Rollback: DELETE FROM type_definition WHERE domain = 'conformance_exception' AND code = 'ref:workspaces.notebook_container_id';

INSERT INTO type_definition (id, domain, code, label, sort_order, active, metadata)
VALUES (
    md5('conformance_exception:ref:workspaces.notebook_container_id')::uuid,
    'conformance_exception',
    'ref:workspaces.notebook_container_id',
    'An identifier issued outside this database',
    1,
    true,
    '{"category": "EXTERNAL_REFERENCE", "owner": "Database owner", "review_by": "2027-01-14"}'::jsonb
)
ON CONFLICT (domain, code) DO NOTHING;
