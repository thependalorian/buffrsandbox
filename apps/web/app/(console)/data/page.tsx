"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
} from "../../../components/ui";

export default function DataPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [datasets, setDatasets] = useState<
    Array<{ slug?: string; rows?: number }>
  >([]);
  const [txs, setTxs] = useState<Array<Record<string, unknown>>>([]);

  const loadCatalog = useCallback(async () => {
    const r = await fetchApi("/synthetic/catalog");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    setError(null);
    const data = r.data as { datasets?: Array<{ slug?: string; rows?: number }> };
    setDatasets(Array.isArray(data.datasets) ? data.datasets : []);
  }, [fetchApi]);

  const loadTx = useCallback(async () => {
    const r = await fetchApi("/bank/transactions?limit=10");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    const data = r.data as { data?: Array<Record<string, unknown>> };
    setTxs(Array.isArray(data.data) ? data.data : []);
  }, [fetchApi]);

  useEffect(() => {
    loadCatalog();
    loadTx();
  }, [loadCatalog, loadTx]);

  return (
    <>
      <PageHeader
        title="Synthetic data"
        description="Catalog and sample transactions. Synthetic only, never production personal data."
        actions={
          <Button
            variant="ghost"
            onClick={() => {
              loadCatalog();
              loadTx();
            }}
          >
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}

      <Callout title="Unbundled read path" tone="info">
        Catalog comes from synthetic-data-service. Sample transactions come from
        bank-simulator-service over HTTP. Synthetic no longer exposes /transactions.
      </Callout>

      <KpiGrid
        items={[
          {
            label: "Datasets",
            value: datasets.length,
            hint: "Catalog entries",
          },
          {
            label: "Sample txs",
            value: txs.length,
            hint: "Latest fetch",
          },
          {
            label: "Personal data posture",
            value: "synthetic",
            hint: "Never production personal data",
          },
        ]}
      />

      <Panel title="Catalog" description="Synthetic Namibian datasets available to workspaces.">
        {datasets.length === 0 ? (
          <EmptyState title="No datasets" />
        ) : (
          <DataTable
            columns={["Slug", "Rows"]}
            rows={datasets.map((d) => [d.slug || "—", String(d.rows ?? "—")])}
          />
        )}
      </Panel>

      <Panel
        title="Sample transactions"
        description="From GET /bank/transactions — holder names in metadata, no merchants JOIN."
      >
        {txs.length === 0 ? (
          <EmptyState title="No transactions" />
        ) : (
          <DataTable
            columns={["ID", "Amount", "Currency", "Status"]}
            rows={txs.map((t) => [
              String(t.id),
              String(t.amount),
              String(t.currency_code || "NAD"),
              String(t.status || "—"),
            ])}
          />
        )}
      </Panel>
    </>
  );
}
