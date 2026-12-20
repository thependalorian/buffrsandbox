-- Comment only (no data or structure change): workspace_dataset_state is now written only by synthetic-data-service, which owns the workspace datasets
-- (the workspace-service writes moved behind an internal HTTP call, so the table has one writer). The 0224 comment named workspace-service as the writer.
-- Rollback: restore the comment text of 0224.
COMMENT ON TABLE workspace_dataset_state IS 'Per-workspace dataset seed fingerprint and reset counter, so each workspace resets to its own seed; written only by synthetic-data-service and read through its catalogue. [domain: 57 Workspace lifecycle; class: internal; stateful: no]';
