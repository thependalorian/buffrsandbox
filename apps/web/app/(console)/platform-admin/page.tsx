"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
  Skeleton,
  StatusBadge,
} from "../../../components/ui";

// T137/X160 + J173 — the platform's highest-privilege actions (emergency-stop,
// case-officer reassignment, org export) had an audit trail but no access
// control beyond "can reach the service," and org export had no console
// surface at all. This page is PLATFORM_ADMIN-only; the actual gates live
// server-side (workspace-service, sandbox-lifecycle-service, identity-service)
// via requirePlatformAdmin() — this client-side check is a UX convenience,
// not the security boundary.
export default function PlatformAdminPage() {
  const { fetchApi, role, apiBase, orgId, userId } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [stopWorkspaceId, setStopWorkspaceId] = useState("");
  const [stopReason, setStopReason] = useState("");

  const [reassignApplicationId, setReassignApplicationId] = useState("");
  const [reassignUserId, setReassignUserId] = useState("");

  const [exportOrgId, setExportOrgId] = useState(orgId || "");

  type Grant = { id: string; status: string; reason: string; expires_at?: string | null; created_at: string };
  const [bgOrgId, setBgOrgId] = useState("");
  const [bgReason, setBgReason] = useState("");
  const [grants, setGrants] = useState<Grant[]>([]);
  const [grantsState, setGrantsState] = useState<"idle" | "loading" | "ready" | "failed">("idle");
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const t = copy.consoleStates.platform;
  const touch = (k: string) => setTouched((x) => ({ ...x, [k]: true }));

  const loadGrants = useCallback(async () => {
    if (!bgOrgId) {
      setGrants([]);
      setGrantsState("idle");
      return;
    }
    setGrantsState("loading");
    const r = await fetchApi("/identity/break-glass", { headers: { "x-org-id": bgOrgId } });
    if (!r.ok) {
      setGrantsState("failed");
      return;
    }
    const d = (r.data || {}) as { grants?: Grant[] };
    setGrants(Array.isArray(d.grants) ? d.grants : []);
    setGrantsState("ready");
  }, [bgOrgId, fetchApi]);

  useEffect(() => {
    loadGrants();
  }, [loadGrants]);

  if (role !== "PLATFORM_ADMIN") {
    return (
      <>
        <PageHeader title={t.title} description={t.description} />
        <EmptyState title={t.deniedTitle} detail={t.deniedDetail} />
      </>
    );
  }

  async function emergencyStop() {
    touch("stopWs");
    touch("stopReason");
    if (!stopWorkspaceId.trim() || !stopReason.trim()) return;
    setBusy("stop");
    const r = await fetchApi(`/workspaces/${stopWorkspaceId}/emergency-stop`, {
      method: "POST",
      body: JSON.stringify({ reason: stopReason, stopped_by_user_id: userId, stopped_by_role: role }),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Emergency stop failed");
      return;
    }
    setNote(`Workspace ${stopWorkspaceId} stopped`);
    setStopWorkspaceId("");
    setStopReason("");
  }

  async function reassignCaseOfficer() {
    touch("reassign");
    if (!reassignApplicationId.trim()) return;
    setBusy("reassign");
    const r = await fetchApi(`/lifecycle/applications/${reassignApplicationId}/assign-case-officer`, {
      method: "POST",
      body: JSON.stringify(reassignUserId ? { user_id: reassignUserId } : {}),
    });
    setBusy(null);
    if (!r.ok) {
      setError(r.error || "Reassignment failed");
      return;
    }
    setNote(`Case officer assigned for ${reassignApplicationId}`);
    setReassignApplicationId("");
    setReassignUserId("");
  }

  async function requestBreakGlass() {
    touch("bgOrg");
    touch("bgReason");
    if (!bgOrgId.trim() || !bgReason.trim()) return;
    setBusy("bg");
    const r = await fetchApi("/identity/break-glass", { method: "POST", body: JSON.stringify({ org_id: bgOrgId, reason: bgReason }) });
    setBusy(null);
    const d = (r.data || {}) as { error?: string };
    if (!r.ok || d.error) {
      setError(d.error ? d.error.replace(/_/g, " ") : r.error || "Request failed");
      return;
    }
    setNote("Access requested. Nothing opens until the tenant approves.");
    setBgReason("");
    loadGrants();
  }

  async function revokeGrant(id: string) {
    await fetchApi(`/identity/break-glass/${id}/revoke`, { method: "POST", body: JSON.stringify({}) });
    loadGrants();
  }

  async function openOrgExport() {
    touch("export");
    if (!exportOrgId.trim()) return;
    const r = await fetchApi(`/identity/orgs/${exportOrgId}/export`);
    const d = (r.data || {}) as { error?: string; detail?: string };
    if (!r.ok || d.error) {
      setError(d.error === "break_glass_required" ? t.exportNeedsGrant : d.error || r.error || "Export failed");
      return;
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(r.data, null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `org-${exportOrgId}-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <PageHeader title={t.title} description={t.description} />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <Callout title={note} tone="ok" /> : null}

      <Panel title="Emergency stop" description="Stops an active workspace mid-test, audit-logged with the operator's identity.">
        <div className="form-row cols-2">
          <Field id="swi" label="Workspace id" required error={touched.stopWs && !stopWorkspaceId.trim() ? t.workspaceRequired : undefined}>
            <input id="swi" value={stopWorkspaceId} onChange={(e) => setStopWorkspaceId(e.target.value)} />
          </Field>
          <Field id="sr" label="Reason" required error={touched.stopReason && !stopReason.trim() ? t.reasonRequired : undefined}>
            <input id="sr" value={stopReason} onChange={(e) => setStopReason(e.target.value)} />
          </Field>
        </div>
        <Button onClick={emergencyStop} disabled={busy === "stop"}>
          {busy === "stop" ? "Stopping" : "Emergency stop"}
        </Button>
      </Panel>

      <Panel title="Case officer reassignment" description="Reassign an application's case officer.">
        <div className="form-row cols-2">
          <Field id="rai" label="Application id" required error={touched.reassign && !reassignApplicationId.trim() ? t.applicationRequired : undefined}>
            <input id="rai" value={reassignApplicationId} onChange={(e) => setReassignApplicationId(e.target.value)} />
          </Field>
          <Field id="rui" label="User id (optional)" hint={t.userIdHint}>
            <input id="rui" value={reassignUserId} onChange={(e) => setReassignUserId(e.target.value)} />
          </Field>
        </div>
        <Button onClick={reassignCaseOfficer} disabled={busy === "reassign"}>
          {busy === "reassign" ? "Reassigning" : "Reassign case officer"}
        </Button>
      </Panel>

      <Panel
        title="Break-glass access"
        description="Reach a tenant's records only through a grant. The tenant's own account holder approves each request, a grant expires at the time shown on it, and every change is logged."
      >
        <div className="form-row cols-2">
          <Field id="bgo" label="Tenant org id" required error={touched.bgOrg && !bgOrgId.trim() ? t.orgRequired : undefined}>
            <input id="bgo" value={bgOrgId} onChange={(e) => setBgOrgId(e.target.value)} />
          </Field>
          <Field id="bgr" label="Reason" required error={touched.bgReason && !bgReason.trim() ? t.breakGlassReasonRequired : undefined}>
            <input id="bgr" value={bgReason} onChange={(e) => setBgReason(e.target.value)} />
          </Field>
        </div>
        <Button onClick={requestBreakGlass} disabled={busy === "bg"}>
          {busy === "bg" ? "Requesting" : "Request access"}
        </Button>
        {grantsState === "loading" ? <Skeleton /> : null}
        {grantsState === "failed" ? <ErrorBanner message={t.grantsFailed} /> : null}
        {grantsState === "ready" && grants.length === 0 ? <EmptyState title={t.grantsEmpty} /> : null}
        {grantsState === "ready" && grants.length > 0 ? (
          <DataTable
            caption={t.grantsCaption}
            columns={[...t.grantColumns]}
            rows={grants.map((g) => [
              g.reason,
              <StatusBadge key={`g-${g.id}`} status={g.status} />,
              g.expires_at || copy.consoleStates.notSet,
              g.status === "APPROVED" ? (
                <Button key={`r-${g.id}`} variant="danger" onClick={() => revokeGrant(g.id)}>
                  Give access back
                </Button>
              ) : null,
            ])}
          />
        ) : null}
      </Panel>

      <Panel title="Org data export" description="Identity-service's org export: organization record, members, API key metadata, status history. Content-hashed and downloaded, same pattern as an exit pack.">
        <Field id="eoi" label="Org id" required error={touched.export && !exportOrgId.trim() ? t.exportOrgRequired : undefined}>
          <input id="eoi" value={exportOrgId} onChange={(e) => setExportOrgId(e.target.value)} />
        </Field>
        <Button onClick={openOrgExport}>Download export</Button>
      </Panel>
    </>
  );
}
