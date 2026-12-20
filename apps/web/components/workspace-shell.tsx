"use client";

import type { ReactNode } from "react";
import { copy } from "../lib/copy";
import { StatusBadge, Tabs } from "./ui";

/** Four-mode rail (Refero collapse): VDI | Code | Notebook | Playground. Terminal lives under Code. */
export type WorkspaceMode = "vdi" | "code" | "notebook" | "playground";

// Idle-timeout display, not a real expiry -- workspaces has no `expires_at`
// column (db/migrations/0061_identity_workspace_lifecycle_hardening.sql
// only added `idle_timeout_minutes` + `last_active_at`; a workspace is
// auto-ABANDONED once now() - last_active_at exceeds the timeout, see
// workspace-service's sweep). Rendered as "idle in Xm" / "idle Xm ago" rather
// than a fabricated expiry date.
function idleTimeoutLabel(lastActiveAt: string, idleTimeoutMinutes: number): string {
  const last = new Date(lastActiveAt).getTime();
  if (Number.isNaN(last)) return "";
  const deadline = last + idleTimeoutMinutes * 60_000;
  const minutesLeft = Math.round((deadline - Date.now()) / 60_000);
  if (minutesLeft > 0) return `idle timeout in ${minutesLeft}m`;
  return `idle timeout ${Math.abs(minutesLeft)}m ago`;
}

export function WorkspaceShell({
  workspaceId,
  status,
  mode,
  onModeChange,
  children,
  idleTimeoutMinutes,
  lastActiveAt,
  vdiAvailable = false,
  notebookAvailable = false,
}: {
  workspaceId: string;
  status: string;
  mode: WorkspaceMode;
  onModeChange: (mode: WorkspaceMode) => void;
  children: ReactNode;
  idleTimeoutMinutes?: number;
  lastActiveAt?: string;
  /** True when workspace-service attached a real code-server container (`container_id`). */
  vdiAvailable?: boolean;
  /** True when a JupyterLab endpoint is attached. */
  notebookAvailable?: boolean;
}) {
  // Four primary modes (docs/DESIGN_SYSTEM.md Section 2.2a). Console/pty is
  // embedded under Code, not a fifth top-level tab.
  const tabs: Array<{ id: WorkspaceMode; label: string; notAvailable?: boolean }> = [
    { id: "vdi", label: "VDI", notAvailable: !vdiAvailable },
    { id: "code", label: "Code", notAvailable: !vdiAvailable },
    { id: "notebook", label: "Notebook", notAvailable: !notebookAvailable },
    { id: "playground", label: "Playground" },
  ];
  const modeContext =
    mode === "vdi"
      ? copy.workspaceFidelity.vdiContext
      : mode === "code"
        ? copy.workspaceFidelity.ideContext
        : mode === "notebook"
          ? notebookAvailable
            ? copy.workspaceFidelity.notebookLiveContext
            : copy.workspaceFidelity.notebookStandinContext
          : copy.workspaceFidelity.playgroundContext;
  return (
    <div className="workspace-shell">
      <div className="workspace-shell-header">
        <div>
          <span className="workspace-shell-id">{workspaceId}</span>
          <StatusBadge status={status} />
          {idleTimeoutMinutes != null && lastActiveAt ? (
            <span className="workspace-shell-idle">{idleTimeoutLabel(lastActiveAt, idleTimeoutMinutes)}</span>
          ) : null}
        </div>
        <span className="workspace-mode-context">{modeContext}</span>
        <Tabs items={tabs} value={mode} onChange={(id) => onModeChange(id as WorkspaceMode)} />
      </div>
      <div className="workspace-shell-body">{children}</div>
    </div>
  );
}
