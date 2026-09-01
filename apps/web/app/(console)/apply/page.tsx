"use client";

import { useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  EmptyState,
  ErrorBanner,
  PageHeader,
  StatusBadge,
} from "../../../components/ui";

export default function ApplyPage() {
  const { fetchApi } = useApi();
  const [title, setTitle] = useState("");
  const [track, setTrack] = useState("FULL");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    const r = await fetchApi("/lifecycle/applications", {
      method: "POST",
      body: JSON.stringify({ title: title || "Sandbox application", track }),
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setResult(null);
      return;
    }
    setResult(r.data as Record<string, unknown>);
  }

  return (
    <>
      <PageHeader
        title="Apply"
        description="Create a sandbox application. Track is set explicitly — never derived from an eligibility score."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <div className="panel">
        <h2>New application</h2>
        <div className="form-row cols-2">
          <div className="field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. account information personal finance pilot"
            />
          </div>
          <div className="field">
            <label htmlFor="track">Track (regulator-assigned)</label>
            <select
              id="track"
              value={track}
              onChange={(e) => setTrack(e.target.value)}
            >
              <option value="FULL">FULL</option>
              <option value="NOTIFICATION">NOTIFICATION</option>
            </select>
          </div>
        </div>
        <Button onClick={submit} disabled={busy}>
          {busy ? "Submitting…" : "Submit application"}
        </Button>
      </div>
      {result ? (
        <div className="panel">
          <h2>Created</h2>
          <p className="muted">
            id: {String(result.id)} · track: {String(result.track)}{" "}
            <StatusBadge status={String(result.status || "DRAFT")} />
          </p>
        </div>
      ) : (
        <EmptyState
          title="No application created this session"
          detail="Submit the form to call sandbox-lifecycle-service via the gateway."
        />
      )}
    </>
  );
}
