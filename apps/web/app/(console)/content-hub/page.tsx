"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, EmptyState, ErrorBanner, LoadingState, PageHeader } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

type Row = { id?: string; title?: string; content_type?: string; status?: string };

export default function ContentHubPage() {
  const { fetchApi } = useApi();
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const r = await fetchApi("/governance/content-hub");
    if (!r.ok) {
      setError(failureMessage(r));
      setState("failed");
      return;
    }
    setRows((r.data as { items?: Row[] }).items ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Content hub" description="Case studies, ebooks, webinars, blog, press and videos." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        {rows.length === 0 ? <EmptyState title="No content" detail="No content items are registered." /> : (
          <DataTable caption="Content hub" columns={["Title", "Type", "Status"]} rows={rows.map((r) => [r.title || "-", r.content_type || "-", <span key="s">{r.status || "-"}</span>])} />
        )}
      </LoadGate>
    </>
  );
}