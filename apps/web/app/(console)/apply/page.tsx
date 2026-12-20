"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  FormRow,
  PageHeader,
  Panel,
  ReturnLink,
  StatusBadge,
} from "../../../components/ui";

type AppRow = { id: string; title?: string; status?: string; track?: string };

export default function ApplyPage() {
  const router = useRouter();
  const { fetchApi } = useApi();
  const [title, setTitle] = useState("");
  const [track, setTrack] = useState("FULL");
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [apps, setApps] = useState<AppRow[]>([]);
  const [listState, setListState] = useState<"loading" | "ready" | "failed">("loading");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [touched, setTouched] = useState(false);
  const t = copy.consoleStates.apply;
  const dirty = Boolean(title.trim()) && !result;

  const loadApps = useCallback(async () => {
    setListState("loading");
    const r = await fetchApi("/lifecycle/applications");
    if (!r.ok) {
      setListState("failed");
      setApps([]);
      return;
    }
    const body = r.data as { applications?: AppRow[] };
    setApps(Array.isArray(body.applications) ? body.applications : []);
    setListState("ready");
  }, [fetchApi]);

  useEffect(() => {
    loadApps();
  }, [loadApps]);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = t.unsavedWarn;
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, t.unsavedWarn]);

  async function submit() {
    setTouched(true);
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    const r = await fetchApi("/lifecycle/applications", {
      method: "POST",
      body: JSON.stringify({ title: title.trim(), track }),
    });
    setBusy(false);
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setResult(null);
      return;
    }
    const data = r.data as Record<string, unknown>;
    setResult(data);
    setTitle("");
    await loadApps();
    if (typeof data.id === "string") {
      router.push(`/lifecycle?id=${encodeURIComponent(data.id)}`);
    }
  }

  return (
    <>
      <ReturnLink href="/innovator-profile" label={t.returnProfile} fallback="/innovator-profile" />
      <PageHeader
        title={t.title}
        description={t.description}
        actions={
          <span className="muted" aria-live="polite">
            {dirty ? t.notSavedState : result ? t.savedState : t.notSavedState}
          </span>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title={copy.nav.innovatorProfile}>
        <p className="muted">{copy.innovatorProfile.missingBeforeSubmit}</p>
        <Button variant="ghost" onClick={() => router.push("/innovator-profile")}>
          {copy.innovatorProfile.openProfile}
        </Button>
      </Panel>
      <Panel title={t.newTitle}>
        <FormRow columns={2}>
          <Field id="title" label={t.titleLabel} hint={t.titleHint} required error={touched && !title.trim() ? t.titleRequired : undefined}>
            <input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field id="track" label={t.trackLabel} hint={t.trackHint}>
            <select id="track" value={track} onChange={(e) => setTrack(e.target.value)}>
              <option value="FULL">FULL</option>
              <option value="NOTIFICATION">NOTIFICATION</option>
            </select>
          </Field>
        </FormRow>
        <Button onClick={submit} disabled={busy}>
          {busy ? t.submitting : t.submit}
        </Button>
      </Panel>
      {result ? (
        <Panel title={t.createdTitle}>
          <p className="muted">{t.createdDetail}</p>
          <p className="muted">
            id: {String(result.id)} / {t.track}: {String(result.track)}{" "}
            <StatusBadge status={String(result.status || "DRAFT")} />
          </p>
          <Button variant="ghost" onClick={() => router.push(`/lifecycle?id=${encodeURIComponent(String(result.id))}`)}>
            {t.trackLive}
          </Button>
        </Panel>
      ) : null}
      <Panel title={t.draftsTitle}>
        {listState === "loading" ? <EmptyState title={t.draftsLoading} detail={copy.workbench.states.loading} /> : null}
        {listState === "failed" ? <EmptyState title={copy.workbench.states.unavailableShort} detail={t.draftsFailed} /> : null}
        {listState === "ready" ? (
          <DataTable
            columns={["Title", "Status", "Track", "Action"]}
            emptyTitle={t.draftsEmpty}
            emptyDetail={t.draftsEmptyDetail}
            rows={apps.map((a) => [
              a.title || a.id,
              <StatusBadge key={`${a.id}-s`} status={String(a.status || "UNKNOWN")} />,
              a.track || "—",
              <Button key={`${a.id}-a`} variant="ghost" onClick={() => router.push(`/lifecycle?id=${encodeURIComponent(a.id)}`)}>
                {t.resume}
              </Button>,
            ])}
          />
        ) : null}
      </Panel>
    </>
  );
}
