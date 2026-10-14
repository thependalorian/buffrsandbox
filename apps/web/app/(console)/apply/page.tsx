"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  EmptyState,
  ErrorBanner,
  Field,
  FormRow,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

export default function ApplyPage() {
  const router = useRouter();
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
        description="Create a sandbox application. The regulator sets the track. An eligibility score never sets it."
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title="New application">
        <FormRow columns={2}>
          <Field id="title" label="Title">
            <input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. account information personal finance pilot"
            />
          </Field>
          <Field id="track" label="Track (regulator-assigned)">
            <select
              id="track"
              value={track}
              onChange={(e) => setTrack(e.target.value)}
            >
              <option value="FULL">FULL</option>
              <option value="NOTIFICATION">NOTIFICATION</option>
            </select>
          </Field>
        </FormRow>
        <p className="muted" style={{ fontSize: "0.85rem", marginTop: "-0.5rem" }}>
          NOTIFICATION is a light-caps track; FULL adds a Testing Agreement, SLA, and exit
          pack. Only the assigned regulator sets which track applies. This form doesn't
          compute one for you.
        </p>
        <Button onClick={submit} disabled={busy}>
          {busy ? "Submitting…" : "Submit application"}
        </Button>
      </Panel>
      {result ? (
        <Panel title="Created">
          <p className="muted">
            id: {String(result.id)} · track: {String(result.track)}{" "}
            <StatusBadge status={String(result.status || "DRAFT")} />
          </p>
          {/* Journey handoff (docs/DESIGN_SYSTEM.md Section 4.1): the next
              real step after submitting is tracking this application through
              its stages, which lives on a separate page — send the user
              there directly instead of leaving them to navigate and re-find
              it themselves in Lifecycle's own applications list. */}
          <Button variant="ghost" onClick={() => router.push("/lifecycle")}>
            Track in Lifecycle →
          </Button>
        </Panel>
      ) : (
        <EmptyState
          title="No application created this session"
          detail="Submit the form to call sandbox-lifecycle-service via the gateway."
        />
      )}
    </>
  );
}
