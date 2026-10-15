"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  PageHeader,
  Panel,
  StatusBadge,
  Tabs,
} from "../../../components/ui";

// oidc-service (clients, discovery) and consent-service (the customer's open banking consents and signed receipts).

type Tab = "consents" | "clients" | "discovery";
type Consent = { id: string; status: string; institution_code: string; oauth_client_id: string; scopes: string[]; expires_at?: string | null; authorized_at?: string | null; sca_method_code?: string | null };
type ClientRow = { client_id: string; tpp_name: string; status: string; token_endpoint_auth_method: string; scope: string; active_keys: number; redirect_uris: string[] };
type Verification = { valid: boolean; hash_matches: boolean; signature_valid: boolean };

const when = (v?: string | null) => (v ? new Date(v).toLocaleString("en-NA") : "-");

export default function OpenBankingPage() {
  const { fetchApi, apiBase, orgId, userId, role } = useApi();
  const [tab, setTab] = useState<Tab>("consents");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [consents, setConsents] = useState<Consent[]>([]);
  const [clients, setClients] = useState<ClientRow[]>([]);
  const [verified, setVerified] = useState<Record<string, Verification>>({});
  const [discovery, setDiscovery] = useState<Record<string, unknown> | null>(null);
  const [keys, setKeys] = useState<Array<Record<string, unknown>>>([]);
  const [name, setName] = useState("");
  const [redirect, setRedirect] = useState("https://");
  const [method, setMethod] = useState("client_secret_basic");
  const [jwk, setJwk] = useState("");
  const [created, setCreated] = useState<Record<string, unknown> | null>(null);

  const loadConsents = useCallback(async () => {
    const r = await fetchApi("/consents/ob-consents");
    if (!r.ok) return setError(r.error || copy.gatewayDown);
    setConsents(((r.data as { consents?: Consent[] })?.consents) ?? []);
  }, [fetchApi]);

  const loadClients = useCallback(async () => {
    const r = await fetchApi("/ob/clients");
    if (!r.ok) return setError(r.error || copy.gatewayDown);
    setClients(((r.data as { clients?: ClientRow[] })?.clients) ?? []);
  }, [fetchApi]);

  const loadDiscovery = useCallback(async () => {
    const [d, k] = await Promise.all([fetchApi("/ob/.well-known/openid-configuration"), fetchApi("/ob/jwks.json")]);
    if (!d.ok) return setError(d.error || copy.gatewayDown);
    setDiscovery(d.data as Record<string, unknown>);
    setKeys(((k.data as { keys?: Array<Record<string, unknown>> })?.keys) ?? []);
  }, [fetchApi]);

  useEffect(() => {
    setError(null);
    if (tab === "consents") void loadConsents();
    if (tab === "clients") void loadClients();
    if (tab === "discovery") void loadDiscovery();
  }, [tab, loadConsents, loadClients, loadDiscovery]);

  async function revoke(id: string) {
    setError(null);
    const r = await fetchApi(`/consents/ob-consents/${id}/revoke`, { method: "POST", body: JSON.stringify({ reason: "Revoked from the console" }) });
    if (!r.ok) return setError(r.error || "Revoke failed");
    setNote("Access revoked. Every token that third party held has ended.");
    await loadConsents();
  }

  /** The receipt needs the caller's identity headers, so a plain link would be refused: fetch it, then open the bytes. */
  async function openPdf(id: string) {
    setError(null);
    try {
      const res = await fetch(`${apiBase}/consents/ob-consents/${id}/receipt.pdf`, { headers: { "x-org-id": orgId, "x-user-id": userId, "x-member-role": role } });
      if (!res.ok) return setError("No receipt has been issued for this consent yet.");
      window.open(URL.createObjectURL(await res.blob()), "_blank", "noopener");
    } catch {
      setError(copy.gatewayDown);
    }
  }

  async function verify(id: string) {
    setError(null);
    const r = await fetchApi(`/consents/ob-consents/${id}/receipt/verify`);
    if (!r.ok) return setError(r.error || "No receipt to verify for this consent");
    setVerified((v) => ({ ...v, [id]: r.data as Verification }));
  }

  async function register() {
    setError(null);
    setCreated(null);
    let body: Record<string, unknown> = { client_name: name, redirect_uris: [redirect], token_endpoint_auth_method: method };
    if (method === "private_key_jwt") {
      try { body = { ...body, jwks: { keys: [JSON.parse(jwk)] } }; } catch { return setError("The key must be a JSON Web Key (JSON)."); }
    }
    const r = await fetchApi("/ob/register", { method: "POST", body: JSON.stringify(body) });
    if (!r.ok) return setError(r.error || "Registration failed");
    setCreated(r.data as Record<string, unknown>);
    setNote("Client registered. It stays pending until a platform administrator activates it.");
    setName("");
    await loadClients();
  }

  return (
    <>
      <PageHeader title={copy.nav.openBanking} description="Approve, review and revoke third party access to bank accounts, and manage the clients that ask for it." />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}
      <Tabs
        value={tab}
        onChange={(id) => { setNote(null); setTab(id as Tab); }}
        items={[{ id: "consents", label: "My consents" }, { id: "clients", label: "Clients" }, { id: "discovery", label: "Discovery and keys" }]}
      />

      {tab === "consents" ? (
        <Panel title={copy.openBanking.consentsTitle} description={copy.openBanking.consentsHelp}>
          {consents.length === 0 ? (
            <EmptyState title={copy.openBanking.consentsEmpty} />
          ) : (
            <DataTable
              columns={["Bank", "Permissions", "Approved with", "Ends", "Status", "Receipt", "Action"]}
              rows={consents.map((c) => [
                c.institution_code,
                (c.scopes ?? []).map((s) => s.replace("banking:", "")).join(", "),
                c.sca_method_code ?? "-",
                when(c.expires_at),
                <StatusBadge key={`s-${c.id}`} status={c.status} />,
                <span key={`r-${c.id}`} className="page-header-actions">
                  <Button variant="ghost" onClick={() => openPdf(c.id)}>PDF</Button>
                  <Button variant="ghost" onClick={() => verify(c.id)}>Verify</Button>
                  {verified[c.id] ? <StatusBadge status={verified[c.id].valid ? "VERIFIED" : "ALTERED"} /> : null}
                </span>,
                c.status === "AUTHORIZED" ? <Button key={`x-${c.id}`} variant="ghost" onClick={() => revoke(c.id)}>Revoke</Button> : "-",
              ])}
            />
          )}
          <p className="muted">{copy.openBanking.receiptHelp}</p>
        </Panel>
      ) : null}

      {tab === "clients" ? (
        <>
          <Panel title={copy.openBanking.clientsTitle} description={copy.openBanking.clientsHelp}>
            {clients.length === 0 ? (
              <EmptyState title={copy.openBanking.clientsEmpty} />
            ) : (
              <DataTable
                columns={["Name", "Client id", "Authentication", "Keys", "Status"]}
                rows={clients.map((c) => [c.tpp_name, c.client_id, c.token_endpoint_auth_method, String(c.active_keys), <StatusBadge key={c.client_id} status={c.status} />])}
              />
            )}
          </Panel>
          <Panel title={copy.openBanking.registerTitle} description={copy.openBanking.registerHelp}>
            <Field label="Client name" id="cn"><input id="cn" value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Redirect address" id="ru"><input id="ru" value={redirect} onChange={(e) => setRedirect(e.target.value)} /></Field>
            <div className="field">
              <label htmlFor="am">Authentication</label>
              <select id="am" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="client_secret_basic">Client secret (Authorization header)</option>
                <option value="client_secret_post">Client secret (request body)</option>
                <option value="private_key_jwt">Signed assertion (private key)</option>
              </select>
            </div>
            {method === "private_key_jwt" ? <Field label="Public key (JSON Web Key with a kid)" id="jw"><textarea id="jw" value={jwk} onChange={(e) => setJwk(e.target.value)} rows={5} /></Field> : null}
            <Button onClick={register} disabled={!name.trim()}>Register client</Button>
            {created ? (
              <div className="panel-desc" role="status">
                <p>client_id: <code>{String(created.client_id)}</code> <StatusBadge status={String(created.status)} /></p>
                {created.client_secret ? <p>client_secret: <code>{String(created.client_secret)}</code></p> : null}
                <p>registration_access_token: <code>{String(created.registration_access_token)}</code></p>
                <p className="muted">{copy.openBanking.secretShownOnce}</p>
              </div>
            ) : null}
          </Panel>
        </>
      ) : null}

      {tab === "discovery" ? (
        <Panel title={copy.openBanking.discoveryTitle} description={copy.openBanking.discoveryHelp}>
          {discovery ? (
            <DataTable
              columns={["Setting", "Value"]}
              rows={Object.entries(discovery).map(([k, v]) => [k, Array.isArray(v) ? v.join(", ") : String(v)])}
            />
          ) : <EmptyState title="Loading" />}
          <h3>Signing keys</h3>
          <DataTable columns={["kid", "Algorithm", "Type"]} rows={keys.map((k) => [String(k.kid), String(k.alg), String(k.kty)])} />
        </Panel>
      ) : null}
    </>
  );
}
