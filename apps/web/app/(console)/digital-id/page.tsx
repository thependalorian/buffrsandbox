"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  ErrorBanner,
  Field,
  KpiGrid,
  Modal,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";
import IdentityCardPreview from "../../../components/IdentityCardPreview";

// digital-id-service (docs/DATABASE.md: id_verification_requests,
// id_verification_status_log, id_verification_checks) -- synthetic e-KYC.
// Document numbers are hashed before insert and never returned.

type Verification = {
  id?: string;
  verified_at?: string | null;
  expires_at?: string | null;
  applicant_ref?: string;
  full_name?: string;
  document_type?: string;
  method?: string;
  status?: string;
  rejected_reason?: string;
};

export default function DigitalIdPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");
  const [items, setItems] = useState<Verification[]>([]);
  const [previewing, setPreviewing] = useState<Verification | null>(null);
  const [applicantRef, setApplicantRef] = useState("applicant-demo-001");
  const [fullName, setFullName] = useState("Demo Applicant");
  const [documentType, setDocumentType] = useState("NAMIBIAN_E_ID");
  const [documentNumber, setDocumentNumber] = useState("DEMO-ID-784512");

  const load = useCallback(async () => {
    const r = await fetchApi("/digital-id/verifications");
    if (!r.ok) {
      setError(failureMessage(r));
      setItems([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { verifications?: Verification[] };
    setItems(Array.isArray(data.verifications) ? data.verifications : []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitVerification() {
    const r = await fetchApi("/digital-id/verifications", {
      method: "POST",
      body: JSON.stringify({
        applicant_ref: applicantRef,
        full_name: fullName,
        document_type: documentType,
        document_number: documentNumber,
        method: "DOCUMENT",
      }),
    });
    if (!r.ok) {
      setError(r.error || "Verification submit failed");
      return;
    }
    load();
  }

  return (
    <>
      <PageHeader
        title={copy.nav.digitalId}
        description="A simulated identity verification on synthetic data. Do not enter real applicant data. Document numbers are hashed before they are stored. A verified result here is not a legal identity check."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <KpiGrid
        items={[
          { label: "Verification requests", value: items.length },
          {
            label: "Verified",
            value: items.filter((i) => i.status === "VERIFIED").length,
          },
        ]}
      />
      </LoadGate>
      <Panel title="Submit verification" description="POST /digital-id/verifications">
        <Field id="applicant-ref" label="Applicant ref" required hint="A synthetic reference, never a real person.">
          <input id="applicant-ref" value={applicantRef} onChange={(e) => setApplicantRef(e.target.value)} />
        </Field>
        <Field id="full-name" label="Full name" required>
          <input id="full-name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        </Field>
        <Field id="doc-type" label="Document type">
          <select id="doc-type" value={documentType} onChange={(e) => setDocumentType(e.target.value)}>
            <option value="NAMIBIAN_E_ID">NAMIBIAN_E_ID</option>
            <option value="NAMIBIAN_ID_BOOK">NAMIBIAN_ID_BOOK</option>
            <option value="PASSPORT">PASSPORT</option>
            <option value="VOTER_CARD">VOTER_CARD</option>
          </select>
        </Field>
        <Field id="doc-number" label="Document number" required hint="Synthetic only. It is hashed before it is stored.">
          <input id="doc-number" value={documentNumber} onChange={(e) => setDocumentNumber(e.target.value)} />
        </Field>
        <Button onClick={submitVerification} disabled={!applicantRef.trim() || !fullName.trim() || !documentNumber.trim()}>Submit</Button>
      </Panel>
      <LoadGate state={state} label={copy.workbench.states.loading}>
      <DataTable
        caption="Verification requests"
        columns={["Applicant ref", "Name", "Document type", "Method", "Status", "Why (if rejected)", "Card"]}
        rows={items.map((i) => [
          i.applicant_ref || "—",
          i.full_name || "—",
          i.document_type || "—",
          i.method || "—",
          <StatusBadge key="s" status={i.status || "UNKNOWN"} />,
          i.status === "REJECTED" ? i.rejected_reason || "No reason recorded" : "—",
          <Button key="preview" variant="ghost" onClick={() => setPreviewing(i)}>
            Preview card
          </Button>,
        ])}
      />
      </LoadGate>
      <Modal
        open={previewing !== null}
        title="Identity card preview (specimen)"
        onClose={() => setPreviewing(null)}
      >
        {previewing ? <IdentityCardPreview record={previewing} /> : null}
      </Modal>
    </>
  );
}
