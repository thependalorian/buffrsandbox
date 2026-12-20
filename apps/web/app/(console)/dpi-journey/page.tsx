"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { RailStateTimeline } from "../../../components/domain";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
} from "../../../components/ui";

/**
 * Stitched DPI demo journey: identity → consent → DigiNam → (optional) PIS evidence.
 * Does not replace the dedicated /digital-id, /consents, /digital-trust, /tpp pages —
 * it exercises the same gateway UPSTREAM_* paths in one operator walkthrough.
 */

type StepLog = { step: string; ok: boolean; detail: string };

export default function DpiJourneyPage() {
  const { fetchApi, persona } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<StepLog[]>([]);
  const [running, setRunning] = useState(false);

  const [fullName, setFullName] = useState("DPI Journey Applicant");
  const [docNumber, setDocNumber] = useState("DPI-DEMO-784512");
  const [granteeOrg, setGranteeOrg] = useState("a0000000-0000-4000-8000-000000000001");
  const [purpose, setPurpose] = useState("");

  function push(step: string, ok: boolean, detail: string) {
    setLogs((prev) => [...prev, { step, ok, detail }]);
  }

  async function runJourney() {
    setRunning(true);
    setError(null);
    setLogs([]);

    // 1) Synthetic e-KYC
    const verify = await fetchApi("/digital-id/verifications", {
      method: "POST",
      body: JSON.stringify({
        applicant_ref: `dpi-journey-${Date.now()}`,
        full_name: fullName,
        document_type: "NAMIBIAN_E_ID",
        document_number: docNumber,
        method: "DOCUMENT",
      }),
    });
    if (!verify.ok) {
      setError(verify.error || "Digital ID step failed");
      push("1. Digital ID", false, verify.error || "failed");
      setRunning(false);
      return;
    }
    const verification = verify.data as { id?: string; status?: string };
    push("1. Digital ID", verification.status === "VERIFIED", `id=${verification.id} status=${verification.status}`);
    if (verification.status !== "VERIFIED" || !verification.id) {
      setError("Synthetic verification did not return VERIFIED. Try a different document number (last hex byte % 10 != 0).");
      setRunning(false);
      return;
    }

    // 2) Consent request + grant + share ID_VERIFICATION_RESULT
    const consentReq = await fetchApi("/consents/consents", {
      method: "POST",
      body: JSON.stringify({
        subject_ref: verification.id,
        grantee_org_id: granteeOrg,
        scope_code: "ID_VERIFICATION_RESULT",
        purpose: purpose.trim(),
      }),
    });
    if (!consentReq.ok) {
      setError(consentReq.error || "Consent request failed");
      push("2a. Consent request", false, consentReq.error || "failed");
      setRunning(false);
      return;
    }
    const consentId = (consentReq.data as { id?: string }).id;
    push("2a. Consent request", true, `id=${consentId}`);

    const grant = await fetchApi(`/consents/consents/${consentId}/grant`, {
      method: "POST",
      body: "{}",
    });
    if (!grant.ok) {
      setError(grant.error || "Consent grant failed");
      push("2b. Consent grant", false, grant.error || "failed");
      setRunning(false);
      return;
    }
    push("2b. Consent grant", true, "GRANTED");

    const share = await fetchApi(`/consents/consents/${consentId}/share`, {
      method: "POST",
      body: JSON.stringify({
        shared_resource_type: "ID_VERIFICATION_RESULT",
        shared_resource_ref: verification.id,
      }),
    });
    if (!share.ok) {
      setError(share.error || "Consent share failed");
      push("2c. Consent share (pulls digital-id check)", false, share.error || "failed");
      setRunning(false);
      return;
    }
    push("2c. Consent share", true, `share_id=${(share.data as { id?: string }).id}`);

    // 3) DigiNam: use seeded ACCREDITED CSP or apply+accredit, issue cert, ADVANCED sign
    const accreds = await fetchApi("/pki/accreditations");
    let cspId =
      accreds.ok
        ? ((accreds.data as { accreditations?: { id?: string; status?: string }[] }).accreditations || []).find(
            (a) => a.status === "ACCREDITED",
          )?.id
        : undefined;

    if (!cspId && persona === "OPERATOR") {
      const apply = await fetchApi("/pki/accreditations", {
        method: "POST",
        body: JSON.stringify({
          applicant_name: "DPI Journey CSP",
          accreditation_class: "PROVIDER",
          product_or_service_name: "DPI journey",
          purpose: purpose.trim(),
        }),
      });
      if (apply.ok) {
        cspId = (apply.data as { id?: string }).id;
        await fetchApi(`/pki/accreditations/${cspId}/accredit`, { method: "POST", body: "{}" });
      }
    }

    if (!cspId) {
      setError("No ACCREDITED CSP found. Switch to OPERATOR, or seed migration 0071 and run the DigiNam smoke.");
      push("3a. DigiNam CSP", false, "no ACCREDITED accreditation");
      setRunning(false);
      return;
    }
    push("3a. DigiNam CSP", true, `csp_accreditation_id=${cspId}`);

    const cert = await fetchApi("/certificates/certificates", {
      method: "POST",
      body: JSON.stringify({
        subject_name: fullName,
        csp_accreditation_id: cspId,
      }),
    });
    if (!cert.ok) {
      setError(cert.error || "Certificate issue failed");
      push("3b. Certificate", false, cert.error || "failed");
      setRunning(false);
      return;
    }
    const serial = (cert.data as { serial_number?: string }).serial_number;
    push("3b. Certificate", true, `serial=${serial}`);

    const sig = await fetchApi("/esignatures/signatures", {
      method: "POST",
      body: JSON.stringify({
        signer_name: fullName,
        document_reference: `dpi-journey://consent/${consentId}`,
        signature_level: "ADVANCED",
        certificate_serial: serial,
      }),
    });
    if (!sig.ok) {
      setError(sig.error || "Signature create failed");
      push("3c. ADVANCED signature", false, sig.error || "failed");
      setRunning(false);
      return;
    }
    const sigId = (sig.data as { id?: string }).id;
    push("3c. ADVANCED signature", true, `electronic_signature_id=${sigId}`);

    push(
      "4. PIS DigiNam evidence",
      true,
      `Attach electronic_signature_id=${sigId} (or certificate_serial=${serial}) on POST /pis/payments when DIGINAM_EVIDENCE_REQUIRED=1. See /tpp for full OB quote→pay path.`,
    );

    setRunning(false);
  }

  return (
    <>
      <PageHeader
        title={copy.nav.dpiJourney}
        description="Stitched DPI demo: synthetic e-KYC → credential-sharing consent (live digital-id check on share) → DigiNam ACCREDITED issue + ADVANCED signature. Sandbox simulation only."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title="Journey inputs" description="Runs through gateway proxies, with no shared-database joins across DPI services.">
        <Field id="full-name" label="Full name">
          <input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field id="doc-number" label="Synthetic document number">
          <input id="doc-number" value={docNumber} onChange={(e) => setDocNumber(e.target.value)} />
        </Field>
        <Field id="grantee" label="Grantee org id">
          <input id="grantee" value={granteeOrg} onChange={(e) => setGranteeOrg(e.target.value)} />
        </Field>
        <Field
          id="purpose"
          label={copy.enteredReasons.purposeLabel}
          hint={copy.enteredReasons.purposeHint}
          required
          error={purpose.length > 0 && !purpose.trim() ? copy.enteredReasons.purposeRequired : undefined}
        >
          <textarea id="purpose" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
        </Field>
        <Button onClick={runJourney} disabled={running || !purpose.trim()}>
          {running ? "Running…" : "Run DPI journey"}
        </Button>
      </Panel>
      {logs.length > 0 ? (
        <Panel title="Steps">
          <RailStateTimeline
            entries={logs.map((l, i) => ({ key: `${l.step}-${i}`, label: l.step, state: l.ok ? "VERIFIED" : "REJECTED", detail: l.detail }))}
          />
        </Panel>
      ) : null}
      <Callout title="Related console pages" tone="ok">
        Dedicated demos remain at /digital-id, /consents, /digital-trust, and /tpp. This page only stitches them.
      </Callout>
    </>
  );
}
