"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { CredentialsPanel, ErrorBanner, PageHeader, type ApiKeyRow } from "../../../components/ui";

// CredentialsPanel (docs/DESIGN_SYSTEM.md Section 2.3 gap closure) -- wired
// live against identity-service's real api_keys table via the gateway's
// /identity prefix (apps/identity-service/src/main.ts's POST/GET /api-keys,
// POST /api-keys/:id/revoke). No new backend work: those endpoints already
// existed, this route was the missing console surface for them.
export default function CredentialsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [apiKeys, setApiKeys] = useState<ApiKeyRow[]>([]);
  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [revealedToken, setRevealedToken] = useState<{ label: string; token: string } | undefined>(undefined);

  const load = useCallback(async () => {
    const r = await fetchApi("/identity/api-keys");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setApiKeys([]);
      return;
    }
    setError(null);
    const data = r.data as { api_keys?: ApiKeyRow[] };
    setApiKeys(Array.isArray(data.api_keys) ? data.api_keys : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function createKey() {
    if (!newLabel.trim()) return;
    setCreating(true);
    const r = await fetchApi("/identity/api-keys", {
      method: "POST",
      body: JSON.stringify({ label: newLabel.trim() }),
    });
    setCreating(false);
    if (!r.ok) {
      setError(r.error || "Could not create the key");
      return;
    }
    const data = r.data as { label?: string; token?: string };
    if (data.token) {
      setRevealedToken({ label: data.label || newLabel.trim(), token: data.token });
    }
    setNewLabel("");
    load();
  }

  async function revokeKey(id: string) {
    const r = await fetchApi(`/identity/api-keys/${id}/revoke`, { method: "POST" });
    if (!r.ok) {
      setError(r.error || "Could not revoke the key");
      return;
    }
    load();
  }

  async function rotateKey(id: string) {
    const r = await fetchApi(`/identity/api-keys/${id}/rotate`, { method: "POST" });
    if (!r.ok) {
      setError(r.error || "Could not rotate the key");
      return;
    }
    const data = r.data as { token?: string; error?: string };
    if (data.error) {
      setError(data.error);
      return;
    }
    if (data.token) {
      const old = apiKeys.find((k) => k.id === id);
      setRevealedToken({ label: old?.label || "Rotated key", token: data.token });
    }
    load();
  }

  return (
    <>
      <PageHeader
        title="Credentials"
        description="API keys for calling sandbox endpoints machine-to-machine, without a user session. Keys expire after 30 days by default. Rotating a key issues a replacement with the same scope and keeps the old key valid for a short grace period, so a caller switches over without downtime."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <CredentialsPanel
        apiKeys={apiKeys}
        newLabel={newLabel}
        onNewLabelChange={setNewLabel}
        onCreate={createKey}
        creating={creating}
        onRevoke={revokeKey}
        onRotate={rotateKey}
        revealedToken={revealedToken}
        onDismissReveal={() => setRevealedToken(undefined)}
      />
    </>
  );
}
