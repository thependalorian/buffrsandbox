"use client";

import { useEffect, useState } from "react";
import { Callout, DataTable, EmptyState, ErrorBanner, PageHeader, Skeleton } from "../../../components/ui";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";

type Entry = { code: string; capability_sentence: string; owning_service: string; class_code: string; class_label: string | null };

const t = copy.consoleStates.capabilities;

/** The capability register: which modules are stand-ins, fixed examples, planned or absent, so no page looks more complete than the platform behind it. */
export default function CapabilitiesPage() {
  const { fetchApi } = useApi();
  const [res, setRes] = useState<{ entries: Entry[]; state: "loading" | "ready" | "failed" }>({ entries: [], state: "loading" });
  useEffect(() => {
    let live = true;
    fetchApi("/regulators/capability-register").then((r) => {
      if (live) setRes(r.ok ? { entries: (r.data as { capabilities?: Entry[] }).capabilities ?? [], state: "ready" } : { entries: [], state: "failed" });
    });
    return () => {
      live = false;
    };
  }, [fetchApi]);

  return (
    <>
      <PageHeader title={copy.nav.capabilities} description={t.description} />
      <Callout title={t.boundaryTitle} tone="info">
        {t.boundaryBody}
      </Callout>
      {res.state === "loading" ? <Skeleton /> : null}
      {res.state === "failed" ? <ErrorBanner message={t.failed} /> : null}
      {res.state === "ready" ? (
        res.entries.length === 0 ? (
          <EmptyState title={t.empty} />
        ) : (
          <DataTable
            caption={t.tableCaption}
            columns={[...t.columns]}
            rows={res.entries.map((e) => [e.code, e.class_label ?? e.class_code, e.capability_sentence, e.owning_service])}
          />
        )
      ) : null}
    </>
  );
}
