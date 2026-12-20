-- workspace_dataset_state held its ids as VARCHAR(36), so workspace_id could not reference workspaces(id) and the
-- conformance view conformance_unconstrained_reference_columns reported it. Both ids become UUID and workspace_id gets a plain
-- foreign key (no cascade: disposal is a soft delete in the application). Checked before writing: 52 rows, 0 without a workspace.
-- Rollback: ALTER COLUMN id, workspace_id TYPE VARCHAR(36) USING ...::text and DROP CONSTRAINT fk_workspace_dataset_state_workspace.
ALTER TABLE workspace_dataset_state ALTER COLUMN id TYPE UUID USING id::uuid;
ALTER TABLE workspace_dataset_state ALTER COLUMN workspace_id TYPE UUID USING workspace_id::uuid;
ALTER TABLE workspace_dataset_state
    ADD CONSTRAINT fk_workspace_dataset_state_workspace FOREIGN KEY (workspace_id) REFERENCES workspaces (id);
