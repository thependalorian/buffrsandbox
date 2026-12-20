"use client";

import { ConsentScopeBadge, failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { downloadCsv } from "../../../lib/csv";
import { PLATFORM_OPERATOR_ORG_ID } from "../../../lib/platform";
import {
  Button,
  DataTable,
  ErrorBanner,
  Field,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

// consent-service — general-purpose credential-sharing consent
// (DigiLocker / Account Aggregator analogue). Distinct from /tpp OB consent.

type Consent = {
  id?: string;
  subject_ref?: string;
  grantee_org_id?: string;
  scope_code?: string;
  purpose?: string;
  status?: string;
};

type ShareRow = {
  id?: string;
  shared_resource_type?: string;
  shared_resource_ref?: string;
  shared_at?: string;
};

export default function ConsentsPage() {
  const { fetchApi, orgId } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<Consent[]>([]);
  const [state, setState] = useState<LoadState>("loading");
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [sharesFor, setSharesFor] = useState<string | null>(null);

  const [subjectRef, setSubjectRef] = useState("subject-demo-001");
  const [granteeOrg, setGranteeOrg] = useState(orgId || PLATFORM_OPERATOR_ORG_ID);
  const [scopeCode, setScopeCode] = useState("ID_VERIFICATION_RESULT");
  const [purpose, setPurpose] = useState("Sandbox credential share demo");
  const [shareVerificationId, setShareVerificationId] = useState("");

  const load = useCallback(async () => {
    const r = await fetchApi("/consents/consents");
    if (!r.ok) {
      setError(failureMessage(r));
      setItems([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { consents?: Consent[] };
    setItems(Array.isArray(data.consents) ? data.consents : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function createConsent() {
    const r = await fetchApi("/consents/consents", {
      method: "POST",
      body: JSON.stringify({
        subject_ref: subjectRef,
        grantee_org_id: granteeOrg,
        scope_code: scopeCode,
        purpose,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Consent create failed");
      return;
    }
    load();
  }

  async function act(id: string, action: "grant" | "deny" | "revoke") {
    const needsReason = action === "deny" || action === "revoke";
    const reason = needsReason
      ? window.prompt(action === "deny" ? "Reason for denial" : "Reason for revocation")
      : null;
    if (needsReason && (!reason || !reason.trim())) {
      setError(`${action === "deny" ? "Denial" : "Revocation"} requires a reason`);
      return;
    }
    const r = await fetchApi(`/consents/consents/${id}/${action}`, {
      method: "POST",
      body: needsReason ? JSON.stringify({ reason: reason!.trim() }) : "{}",
    });
    if (!r.ok) {
      setError(r.error || "Action failed");
      return;
    }
    load();
  }

  async function shareUnder(id: string, consentScope?: string) {
    if (!shareVerificationId.trim()) {
      setError("Enter a digital-id verification id to share (ID_VERIFICATION_RESULT pulls live /check)");
      return;
    }
    const resourceType =
      consentScope === "ID_VERIFICATION_RESULT" ? "ID_VERIFICATION_RESULT" : consentScope || "GENERIC";
    const r = await fetchApi(`/consents/consents/${id}/share`, {
      method: "POST",
      body: JSON.stringify({
        shared_resource_type: resourceType,
        shared_resource_ref: shareVerificationId.trim(),
      }),
    });
    if (!r.ok) {
      setError(r.error || "Share failed");
      return;
    }
    await loadShares(id);
  }

  async function loadShares(id: string) {
    const r = await fetchApi(`/consents/consents/${id}/shares`);
    if (!r.ok) {
      setError(r.error || "Shares load failed");
      return;
    }
    setSharesFor(id);
    setShares(((r.data as { shares?: ShareRow[] }).shares || []) as ShareRow[]);
  }

  function exportCsv() {
    downloadCsv(
      `consents-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Subject", "Grantee org", "Scope", "Purpose", "Status", "Id"],
      items.map((c) => [
        c.subject_ref || "",
        c.grantee_org_id || "",
        c.scope_code || "",
        c.purpose || "",
        c.status || "",
        c.id || "",
      ]),
    );
  }

  return (
    <>
      <PageHeader
        title={copy.nav.consents}
        description="Credential-sharing consent for identity documents, KYC profiles, tax certificates and land records, all synthetic. It is separate from the account-data consent in open banking."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
            <Button variant="ghost" onClick={exportCsv} disabled={items.length === 0}>
              {copy.observationDeck.exportCsv}
            </Button>
          </div>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <KpiGrid items={[{ label: "Consent requests", value: items.length }]} />
      </LoadGate>
      <Panel title="Request consent" description="POST /consents/consents">
        <Field id="subject" label="Subject ref" required hint="A synthetic reference, never a real person.">
          <input id="subject" value={subjectRef} onChange={(e) => setSubjectRef(e.target.value)} />
        </Field>
        <Field id="grantee" label="Grantee org id" required>
          <input id="grantee" value={granteeOrg} onChange={(e) => setGranteeOrg(e.target.value)} />
        </Field>
        <Field id="scope" label="Scope">
          <select id="scope" value={scopeCode} onChange={(e) => setScopeCode(e.target.value)}>
            <option value="ID_VERIFICATION_RESULT">{copy.scopes.ID_VERIFICATION_RESULT}</option>
            <option value="IDENTITY_DOCUMENT">{copy.scopes.IDENTITY_DOCUMENT}</option>
            <option value="KYC_PROFILE">{copy.scopes.KYC_PROFILE}</option>
            <option value="TAX_CERTIFICATE">{copy.scopes.TAX_CERTIFICATE}</option>
            <option value="LAND_RECORD">{copy.scopes.LAND_RECORD}</option>
          </select>
        </Field>
        <Field id="purpose" label="Purpose" required hint="The reason shown in the audit trail.">
          <input id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
        </Field>
        <Button onClick={createConsent} disabled={!subjectRef.trim() || !granteeOrg.trim() || !purpose.trim()}>Request</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <DataTable
        caption="Consent requests"
        columns={["Subject", "Grantee org", "Scope", "Purpose", "Status", ""]}
        rows={items.map((c) => [
          c.subject_ref || "—",
          c.grantee_org_id || "—",
          <ConsentScopeBadge key="sc" scope={c.scope_code} />,
          c.purpose || "—",
          <StatusBadge key="s" status={c.status || "UNKNOWN"} />,
          c.id && c.status === "REQUESTED" ? (
            <>
              <Button key="g" variant="ghost" onClick={() => act(String(c.id), "grant")}>
                Grant
              </Button>
              <Button key="d" variant="danger" onClick={() => act(String(c.id), "deny")}>
                Deny
              </Button>
            </>
          ) : c.id && c.status === "GRANTED" ? (
            <>
              <Button key="share" variant="ghost" onClick={() => shareUnder(String(c.id), c.scope_code)}>
                Share
              </Button>
              <Button key="shares" variant="ghost" onClick={() => loadShares(String(c.id))}>
                View shares
              </Button>
              <Button key="r" variant="danger" onClick={() => act(String(c.id), "revoke")}>
                Revoke
              </Button>
            </>
          ) : (
            "—"
          ),
        ])}
      />
      </LoadGate>
      <Panel title="Share under GRANTED consent" description="For ID_VERIFICATION_RESULT, shared_resource_ref must be a VERIFIED digital-id request id">
        <Field id="ver-id" label="Digital-id verification id">
          <input
            id="ver-id"
            value={shareVerificationId}
            onChange={(e) => setShareVerificationId(e.target.value)}
            placeholder="UUID from /digital-id"
          />
        </Field>
      </Panel>
      {sharesFor ? (
        <Panel title={`Audit: consent_data_shares for ${sharesFor}`}>
          <DataTable
            caption="Shares recorded under this consent"
            columns={["Share id", "Type", "Ref", "Shared at"]}
            rows={shares.map((s) => [
              s.id || "—",
              s.shared_resource_type || "—",
              s.shared_resource_ref || "—",
              s.shared_at ? new Date(s.shared_at).toLocaleString() : "—",
            ])}
          />
        </Panel>
      ) : null}
    </>
  );
}
