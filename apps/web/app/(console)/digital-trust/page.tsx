"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  DataTable,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
  StatusBadge,
  Tabs,
} from "../../../components/ui";

// DigiNam PKI cluster -- pki-service (csp_accreditations), certificate-service
// (digital_certificates), esignature-service (electronic_signatures) --
// deliberately three services (docs/service-boundaries.md), but one console
// page: they're usually viewed as one logical flow (accredit -> issue
// certificate -> sign), so tab-switching within one shell (Tabs primitive)
// is the right UI shape even though the backend stays split.
// OPERATOR persona gets write actions; REGULATOR stays oversight/read.

type Accreditation = {
  id?: string;
  applicant_name?: string;
  accreditation_class?: string;
  certificate_number?: string;
  status?: string;
};

type Certificate = {
  id?: string;
  subject_name?: string;
  serial_number?: string;
  status?: string;
  not_before?: string;
  not_after?: string;
  csp_accreditation_id?: string;
};

type Signature = {
  id?: string;
  signer_name?: string;
  document_reference?: string;
  signature_level?: string;
  status?: string;
};

export default function DigitalTrustPage() {
  const { fetchApi, persona } = useApi();
  const canWrite = persona === "OPERATOR";
  const [tab, setTab] = useState("accreditations");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [accreditations, setAccreditations] = useState<Accreditation[]>([]);
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [signatures, setSignatures] = useState<Signature[]>([]);

  const [applicantName, setApplicantName] = useState("Demo CSP Applicant");
  const [accreditationClass, setAccreditationClass] = useState("PROVIDER");
  const [productName, setProductName] = useState("Sandbox DigiNam CSP");
  const [subjectName, setSubjectName] = useState("Demo Certificate Subject");
  const [cspAccreditationId, setCspAccreditationId] = useState("");
  const [signerName, setSignerName] = useState("Demo Signer");
  const [documentRef, setDocumentRef] = useState("sandbox://diginam/doc");
  const [signatureLevel, setSignatureLevel] = useState("ADVANCED");
  const [certSerial, setCertSerial] = useState("");

  const load = useCallback(async () => {
    const [a, c, s] = await Promise.all([
      fetchApi("/pki/accreditations"),
      fetchApi("/certificates/certificates"),
      fetchApi("/esignatures/signatures"),
    ]);
    if (!a.ok && !c.ok && !s.ok) {
      setError(copy.gatewayDown);
    } else {
      setError(null);
    }
    const accreds = a.ok ? ((a.data as { accreditations?: Accreditation[] }).accreditations || []) : [];
    const certs = c.ok ? ((c.data as { certificates?: Certificate[] }).certificates || []) : [];
    const sigs = s.ok ? ((s.data as { signatures?: Signature[] }).signatures || []) : [];
    setAccreditations(accreds);
    setCertificates(certs);
    setSignatures(sigs);
    setCspAccreditationId((prev) => {
      if (prev) return prev;
      return accreds.find((x) => x.status === "ACCREDITED")?.id || "";
    });
    setCertSerial((prev) => {
      if (prev) return prev;
      return certs.find((x) => x.status === "ISSUED")?.serial_number || "";
    });
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function applyAccreditation() {
    setNotice(null);
    const r = await fetchApi("/pki/accreditations", {
      method: "POST",
      body: JSON.stringify({
        applicant_name: applicantName,
        accreditation_class: accreditationClass,
        product_or_service_name: productName,
        purpose: "console operator demo accreditation",
      }),
    });
    if (!r.ok) {
      setError(r.error || "Accreditation apply failed");
      return;
    }
    setNotice(`Accreditation applied: ${(r.data as { id?: string }).id}`);
    load();
  }

  async function accreditRow(id: string) {
    setNotice(null);
    const r = await fetchApi(`/pki/accreditations/${id}/accredit`, { method: "POST", body: "{}" });
    if (!r.ok) {
      setError(r.error || "Accredit failed");
      return;
    }
    setNotice(`Accredited ${id}`);
    setCspAccreditationId(id);
    load();
  }

  async function issueCertificate() {
    setNotice(null);
    const r = await fetchApi("/certificates/certificates", {
      method: "POST",
      body: JSON.stringify({
        subject_name: subjectName,
        csp_accreditation_id: cspAccreditationId,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Certificate issue failed");
      return;
    }
    const serial = (r.data as { serial_number?: string }).serial_number;
    setNotice(`Issued certificate serial ${serial}`);
    if (serial) setCertSerial(serial);
    load();
  }

  async function createSignature() {
    setNotice(null);
    const r = await fetchApi("/esignatures/signatures", {
      method: "POST",
      body: JSON.stringify({
        signer_name: signerName,
        document_reference: documentRef,
        signature_level: signatureLevel,
        certificate_serial: signatureLevel === "ORDINARY" ? undefined : certSerial,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Signature create failed");
      return;
    }
    setNotice(`Signature created: ${(r.data as { id?: string }).id}`);
    load();
  }

  return (
    <>
      <PageHeader
        title={copy.nav.digitalTrust}
        description="CRAN Root CA simulation under ETA 2019 Chapter 5: accreditation, digital certificates, and electronic signatures -- three services, one console view. Sandbox simulation only, not a real CA trust chain."
        tabs={
          <Tabs
            items={[
              { id: "accreditations", label: "Accreditations" },
              { id: "certificates", label: "Certificates" },
              { id: "signatures", label: "Signatures" },
            ]}
            value={tab}
            onChange={setTab}
          />
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {notice ? (
        <Callout title="Operator action" tone="ok">
          {notice}
        </Callout>
      ) : null}
      {!canWrite ? (
        <Callout title="Read-only persona" tone="warn">
          Switch to Platform operator to accredit CSPs, issue certificates, or create signatures. Regulator stays oversight/read.
        </Callout>
      ) : null}

      {tab === "accreditations" ? (
        <>
          <DataTable
            columns={["Applicant", "Class", "Certificate #", "Status", ""]}
            rows={accreditations.map((a) => [
              a.applicant_name || "—",
              a.accreditation_class || "—",
              a.certificate_number || "—",
              <StatusBadge key="s" status={a.status || "UNKNOWN"} />,
              canWrite && a.id && a.status === "PENDING" ? (
                <Button key="ac" variant="ghost" onClick={() => accreditRow(String(a.id))}>
                  Accredit
                </Button>
              ) : (
                "—"
              ),
            ])}
          />
          {canWrite ? (
            <Panel title="Apply for CSP accreditation" description="POST /pki/accreditations then Accredit">
              <Field id="applicant" label="Applicant name">
                <input id="applicant" value={applicantName} onChange={(e) => setApplicantName(e.target.value)} />
              </Field>
              <Field id="aclass" label="Class">
                <select
                  id="aclass"
                  value={accreditationClass}
                  onChange={(e) => setAccreditationClass(e.target.value)}
                >
                  <option value="PROVIDER">PROVIDER</option>
                  <option value="PRODUCT">PRODUCT</option>
                  <option value="SERVICE">SERVICE</option>
                </select>
              </Field>
              <Field id="product" label="Product / service">
                <input id="product" value={productName} onChange={(e) => setProductName(e.target.value)} />
              </Field>
              <Button onClick={applyAccreditation}>Apply</Button>
            </Panel>
          ) : null}
        </>
      ) : null}

      {tab === "certificates" ? (
        <>
          <DataTable
            columns={["Subject", "Serial", "Status", "Valid from", "Valid until"]}
            rows={certificates.map((c) => [
              c.subject_name || "—",
              c.serial_number || "—",
              <StatusBadge key="s" status={c.status || "UNKNOWN"} />,
              c.not_before ? new Date(c.not_before).toLocaleDateString() : "—",
              c.not_after ? new Date(c.not_after).toLocaleDateString() : "—",
            ])}
          />
          {canWrite ? (
            <Panel
              title="Issue certificate"
              description="Requires ACCREDITED csp_accreditation_id (sandbox DigiNam integrity rule)"
            >
              <Field id="subject" label="Subject name">
                <input id="subject" value={subjectName} onChange={(e) => setSubjectName(e.target.value)} />
              </Field>
              <Field id="csp-id" label="CSP accreditation id">
                <input
                  id="csp-id"
                  value={cspAccreditationId}
                  onChange={(e) => setCspAccreditationId(e.target.value)}
                />
              </Field>
              <Button onClick={issueCertificate}>Issue</Button>
            </Panel>
          ) : null}
        </>
      ) : null}

      {tab === "signatures" ? (
        <>
          <DataTable
            columns={["Signer", "Document ref", "Level", "Status"]}
            rows={signatures.map((s) => [
              s.signer_name || "—",
              s.document_reference || "—",
              s.signature_level || "—",
              <StatusBadge key="s" status={s.status || "UNKNOWN"} />,
            ])}
          />
          {canWrite ? (
            <Panel title="Create electronic signature" description="ADVANCED/RECOGNISED require an ISSUED certificate serial">
              <Field id="signer" label="Signer name">
                <input id="signer" value={signerName} onChange={(e) => setSignerName(e.target.value)} />
              </Field>
              <Field id="docref" label="Document reference">
                <input id="docref" value={documentRef} onChange={(e) => setDocumentRef(e.target.value)} />
              </Field>
              <Field id="level" label="Signature level">
                <select id="level" value={signatureLevel} onChange={(e) => setSignatureLevel(e.target.value)}>
                  <option value="ORDINARY">ORDINARY</option>
                  <option value="ADVANCED">ADVANCED</option>
                  <option value="RECOGNISED">RECOGNISED</option>
                </select>
              </Field>
              <Field id="serial" label="Certificate serial">
                <input id="serial" value={certSerial} onChange={(e) => setCertSerial(e.target.value)} />
              </Field>
              <Button onClick={createSignature}>Sign</Button>
            </Panel>
          ) : null}
        </>
      ) : null}
    </>
  );
}
