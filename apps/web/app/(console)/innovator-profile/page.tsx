"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  ErrorBanner,
  Field,
  FormRow,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type ProfileForm = {
  legal_form: string;
  registration_number: string;
  registering_authority: string;
  country_code: string;
  sector: string;
  stage: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  pep_flag: boolean;
  beneficial_owner_declared: boolean;
};

const EMPTY: ProfileForm = {
  legal_form: "STARTUP",
  registration_number: "",
  registering_authority: "",
  country_code: "NA",
  sector: "",
  stage: "",
  contact_name: "",
  contact_email: "",
  contact_phone: "",
  pep_flag: false,
  beneficial_owner_declared: false,
};

const LEGAL_FORMS = ["INDIVIDUAL", "STARTUP", "REGISTERED_COMPANY"] as const;

/** G-056: structured innovator legal-form profile. Mirrors credentials/apply: useApi + Field/Panel. */
export default function InnovatorProfilePage() {
  const { fetchApi, orgId } = useApi();
  const [form, setForm] = useState<ProfileForm>(EMPTY);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const r = await fetchApi(`/identity/orgs/${orgId}/innovator-profile`);
    if (r.status === 404) {
      setForm(EMPTY);
      setStatus(null);
      setError(null);
      setLoaded(true);
      return;
    }
    if (!r.ok) {
      setError(r.error || copy.innovatorProfile.loadFailed);
      setLoaded(true);
      return;
    }
    const d = r.data as Partial<ProfileForm> & { status?: string };
    setForm({
      legal_form: d.legal_form || "STARTUP",
      registration_number: d.registration_number || "",
      registering_authority: d.registering_authority || "",
      country_code: d.country_code || "NA",
      sector: d.sector || "",
      stage: d.stage || "",
      contact_name: d.contact_name || "",
      contact_email: d.contact_email || "",
      contact_phone: d.contact_phone || "",
      pep_flag: d.pep_flag === true,
      beneficial_owner_declared: d.beneficial_owner_declared === true,
    });
    setStatus(d.status || null);
    setError(null);
    setLoaded(true);
  }, [fetchApi, orgId]);

  useEffect(() => {
    setLoaded(false);
    load();
  }, [load]);

  function setField<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function save() {
    setBusy(true);
    setError(null);
    setMessage(null);
    if (form.legal_form === "REGISTERED_COMPANY" && !form.registration_number.trim()) {
      setError(copy.innovatorProfile.registrationRequired);
      setBusy(false);
      return;
    }
    const r = await fetchApi(`/identity/orgs/${orgId}/innovator-profile`, {
      method: "PUT",
      body: JSON.stringify({
        legal_form: form.legal_form,
        registration_number: form.registration_number.trim() || null,
        registering_authority: form.registering_authority.trim() || null,
        country_code: form.country_code.trim() || null,
        sector: form.sector.trim() || null,
        stage: form.stage.trim() || null,
        contact_name: form.contact_name.trim() || null,
        contact_email: form.contact_email.trim() || null,
        contact_phone: form.contact_phone.trim() || null,
        pep_flag: form.pep_flag,
        beneficial_owner_declared: form.beneficial_owner_declared,
      }),
    });
    setBusy(false);
    if (!r.ok) {
      const code =
        r.data && typeof r.data === "object" && "error" in r.data
          ? String((r.data as { error?: string }).error || "")
          : "";
      setError(
        code === "registration_number_required_for_registered_company"
          ? copy.innovatorProfile.registrationRequired
          : r.error || copy.innovatorProfile.saveFailed,
      );
      return;
    }
    const d = r.data as { status?: string };
    setStatus(d.status || "ACTIVE");
    setMessage(copy.innovatorProfile.saved);
  }

  return (
    <>
      <PageHeader title={copy.innovatorProfile.title} description={copy.innovatorProfile.description} />
      {error ? <ErrorBanner message={error} /> : null}
      {message ? <p className="muted">{message}</p> : null}
      <Panel title={copy.innovatorProfile.panelTitle}>
        {status ? (
          <p className="muted" style={{ marginTop: 0 }}>
            Status: <StatusBadge status={status} />
          </p>
        ) : null}
        {!loaded ? (
          <p className="muted">Loading…</p>
        ) : (
          <>
            <FormRow columns={2}>
              <Field id="legal_form" label={copy.innovatorProfile.legalForm}>
                <select
                  id="legal_form"
                  value={form.legal_form}
                  onChange={(e) => setField("legal_form", e.target.value)}
                >
                  {LEGAL_FORMS.map((code) => (
                    <option key={code} value={code}>
                      {copy.innovatorProfile.legalForms[code] || code}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="country_code" label={copy.innovatorProfile.countryCode}>
                <input
                  id="country_code"
                  value={form.country_code}
                  maxLength={2}
                  onChange={(e) => setField("country_code", e.target.value.toUpperCase())}
                />
              </Field>
            </FormRow>
            {form.legal_form === "REGISTERED_COMPANY" ? (
              <FormRow columns={2}>
                <Field id="registration_number" label={copy.innovatorProfile.registrationNumber}>
                  <input
                    id="registration_number"
                    value={form.registration_number}
                    onChange={(e) => setField("registration_number", e.target.value)}
                  />
                </Field>
                <Field id="registering_authority" label={copy.innovatorProfile.registeringAuthority}>
                  <input
                    id="registering_authority"
                    value={form.registering_authority}
                    onChange={(e) => setField("registering_authority", e.target.value)}
                    placeholder="e.g. BIPA"
                  />
                </Field>
              </FormRow>
            ) : null}
            <FormRow columns={2}>
              <Field id="sector" label={copy.innovatorProfile.sector}>
                <input id="sector" value={form.sector} onChange={(e) => setField("sector", e.target.value)} />
              </Field>
              <Field id="stage" label={copy.innovatorProfile.stage}>
                <input id="stage" value={form.stage} onChange={(e) => setField("stage", e.target.value)} />
              </Field>
            </FormRow>
            <FormRow columns={2}>
              <Field id="contact_name" label={copy.innovatorProfile.contactName}>
                <input
                  id="contact_name"
                  value={form.contact_name}
                  onChange={(e) => setField("contact_name", e.target.value)}
                />
              </Field>
              <Field id="contact_email" label={copy.innovatorProfile.contactEmail}>
                <input
                  id="contact_email"
                  type="email"
                  value={form.contact_email}
                  onChange={(e) => setField("contact_email", e.target.value)}
                />
              </Field>
            </FormRow>
            <FormRow columns={2}>
              <Field id="contact_phone" label={copy.innovatorProfile.contactPhone}>
                <input
                  id="contact_phone"
                  value={form.contact_phone}
                  onChange={(e) => setField("contact_phone", e.target.value)}
                />
              </Field>
            </FormRow>
            <label className="muted" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.pep_flag}
                onChange={(e) => setField("pep_flag", e.target.checked)}
              />
              {copy.innovatorProfile.pepFlag}
            </label>
            <label className="muted" style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.beneficial_owner_declared}
                onChange={(e) => setField("beneficial_owner_declared", e.target.checked)}
              />
              {copy.innovatorProfile.beneficialOwner}
            </label>
            <Button onClick={save} disabled={busy}>
              {busy ? copy.innovatorProfile.saving : copy.innovatorProfile.save}
            </Button>
          </>
        )}
      </Panel>
    </>
  );
}
