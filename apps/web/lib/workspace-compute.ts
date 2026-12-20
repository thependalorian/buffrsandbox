/** Real VDI/Code compute: workspace-service attached a code-server container. Never string-match endpoint_url alone. */
export function hasRealCompute(w: {
  container_id?: string | null;
  endpoint_url?: string | null;
}): boolean {
  return Boolean(w.container_id && w.endpoint_url);
}

/** Live ttyd (or combined-image terminal port). */
export function hasTerminalCompute(w: {
  terminal_endpoint_url?: string | null;
  container_id?: string | null;
}): boolean {
  return Boolean(w.container_id && w.terminal_endpoint_url);
}

/** Freeform JupyterLab sidecar. */
export function hasNotebookCompute(w: {
  notebook_endpoint_url?: string | null;
  notebook_container_id?: string | null;
}): boolean {
  return Boolean(w.notebook_container_id && w.notebook_endpoint_url);
}

/** True when server already warned, or client-side remaining idle ≤ 20% of budget (sweep threshold). */
export function idleWarnDue(w: {
  idle_warned_at?: string | null;
  last_active_at?: string | null;
  idle_timeout_minutes?: number | null;
}): boolean {
  if (w.idle_warned_at) return true;
  if (w.last_active_at == null || w.idle_timeout_minutes == null || w.idle_timeout_minutes <= 0) return false;
  const last = new Date(w.last_active_at).getTime();
  if (Number.isNaN(last)) return false;
  const deadline = last + w.idle_timeout_minutes * 60_000;
  const minutesLeft = (deadline - Date.now()) / 60_000;
  return minutesLeft <= w.idle_timeout_minutes * 0.2;
}

/** Response body looks like a deliberate bank-simulator fault. */
export function responseHasFaultSignal(body: unknown): boolean {
  if (!body || typeof body !== "object") return false;
  const o = body as Record<string, unknown>;
  if (typeof o.error_behavior === "string" && o.error_behavior.length > 0) return true;
  if (typeof o.error === "string" && o.error.length > 0 && ("message" in o || "error_behavior" in o)) return true;
  return false;
}
