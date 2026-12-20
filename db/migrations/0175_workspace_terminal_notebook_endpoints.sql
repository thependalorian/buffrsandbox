-- Workspace Code terminal (ttyd) and freeform JupyterLab endpoint columns.
-- Companion URLs to endpoint_url / container_id; cleared on DESTROYED like the IDE fields.

ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS terminal_endpoint_url TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS terminal_host_port INT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS notebook_endpoint_url TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS notebook_container_id TEXT;
ALTER TABLE workspaces ADD COLUMN IF NOT EXISTS notebook_host_port INT;

COMMENT ON COLUMN workspaces.terminal_endpoint_url IS 'Browser URL for the workspace ttyd terminal (loopback host port).';
COMMENT ON COLUMN workspaces.terminal_host_port IS 'Host port published for ttyd on the IDE container (or sibling).';
COMMENT ON COLUMN workspaces.notebook_endpoint_url IS 'Browser URL for the workspace JupyterLab iframe.';
COMMENT ON COLUMN workspaces.notebook_container_id IS 'Docker id of the JupyterLab container for this workspace.';
COMMENT ON COLUMN workspaces.notebook_host_port IS 'Host port published for JupyterLab.';
