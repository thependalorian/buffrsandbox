"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { Callout, DataTable, EmptyState, ErrorBanner, KpiGrid, LiveStatus, PageHeader, Panel, Skeleton, StatusBadge } from "../../../components/ui";
import { LegalBasis } from "../../../components/LegalBasis";

type Row = Record<string, string | number | null>;
type Slice = { state: "loading" | "ready" | "failed"; rows: Row[] };
const LOADING: Slice = { state: "loading", rows: [] };

export default function FrameworkRegisterPage() {
  const { fetchApi } = useApi();
  const t = copy.consoleStates.framework;
  const [versions, setVersions] = useState<Slice>(LOADING);
  const [adoptions, setAdoptions] = useState<Slice>(LOADING);
  const [changes, setChanges] = useState<Slice>(LOADING);

  const load = useCallback(async () => {
    const slice = (r: { ok: boolean; data: unknown }, key: string): Slice =>
      r.ok ? { state: "ready", rows: ((r.data as Record<string, Row[] | undefined>)[key] ?? []) } : { state: "failed", rows: [] };
    const [v, a, c] = await Promise.all([fetchApi("/framework-register/versions"), fetchApi("/framework-register/adoptions"), fetchApi("/framework-register/change-requests")]);
    setVersions(slice(v, "versions"));
    setAdoptions(slice(a, "adoptions"));
    setChanges(slice(c, "change_requests"));
  }, [fetchApi]);
  useEffect(() => { load(); }, [load]);

  // A figure appears only when its own register was read. A failed read is left out, never shown as zero.
  const measures = [
    { label: t.measureVersions, s: versions },
    { label: t.measureAdoptions, s: adoptions },
    { label: t.measureChanges, s: changes },
  ].filter((m) => m.s.state === "ready").map((m) => ({ label: m.label, value: m.s.rows.length }));
  const anyFailed = [versions, adoptions, changes].some((s) => s.state === "failed");
  const loading = [versions, adoptions, changes].some((s) => s.state === "loading");

  return (
    <>
      <PageHeader title={copy.nav.frameworkRegister} description={copy.revenue.frameworkDescription} />
      <LiveStatus message={loading ? t.loading : ""} />
      {anyFailed ? <ErrorBanner message={t.failed} /> : null}
      {measures.length > 0 ? <KpiGrid items={measures} /> : null}
      {adoptions.state === "ready" && adoptions.rows.length === 0 ? <Callout title={copy.revenue.noAdoption} /> : null}
      <Panel title={t.versionsTitle}>
        {versions.state === "loading" ? <Skeleton /> : versions.state === "failed" ? null : versions.rows.length === 0 ? (
          <EmptyState title={t.versionsEmpty} />
        ) : (
          <DataTable caption={t.versionsCaption} columns={[...t.versionColumns]} rows={versions.rows.map((v) => [String(v.version_number ?? copy.observation.notAvailable), String(v.issued_on ?? copy.observation.notAvailable), String(v.summary ?? copy.observation.notAvailable), <StatusBadge key="s" status={String(v.status ?? "UNKNOWN")} />])} />
        )}
      </Panel>
      <Panel title={t.changesTitle}>
        {changes.state === "loading" ? <Skeleton /> : changes.state === "failed" ? null : changes.rows.length === 0 ? (
          <EmptyState title={t.changesEmpty} />
        ) : (
          <DataTable caption={t.changesCaption} columns={[...t.changeColumns]} rows={changes.rows.map((c) => [String(c.title ?? copy.observation.notAvailable), String(c.proposed_by_regulator_code ?? copy.observation.notAvailable), <StatusBadge key="s" status={String(c.status ?? "UNKNOWN")} />])} />
        )}
      </Panel>
      <LegalBasis service="framework-register-service" />
    </>
  );
}
