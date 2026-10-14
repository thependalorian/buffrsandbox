"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import Link from "next/link";
import {
  Button,
  Callout,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type PiiAttestation = {
  id?: string;
  records_scanned?: number;
  findings_count?: number;
  passed?: boolean;
  content_hash?: string;
  created_at?: string;
};

export default function DataPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [datasets, setDatasets] = useState<
    Array<{ slug?: string; rows?: number }>
  >([]);
  const [txs, setTxs] = useState<Array<Record<string, unknown>>>([]);
  const [attestation, setAttestation] = useState<PiiAttestation | null>(null);
  const [attesting, setAttesting] = useState(false);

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

  const loadAttestation = useCallback(async () => {
    const r = await fetchApi("/synthetic/pii-attestation/latest");
    if (!r.ok) return;
    const data = r.data as { attestation?: PiiAttestation | null };
    setAttestation(data.attestation ?? null);
  }, [fetchApi]);

  useEffect(() => {
    loadCatalog();
    loadTx();
    loadAttestation();
  }, [loadCatalog, loadTx, loadAttestation]);

  async function runAttestation() {
    setAttesting(true);
    const r = await fetchApi("/synthetic/pii-attestation/run", { method: "POST" });
    setAttesting(false);
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      return;
    }
    setAttestation(r.data as PiiAttestation);
  }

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

      <Panel
        title="Catalog"
        description="Synthetic Namibian datasets available to workspaces."
        actions={
          <Link href="/workspaces" className="btn btn-primary">
            Provision a workspace
          </Link>
        }
      >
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
        title="PII attestation (D35/D36)"
        description="Regulator-presentable, signed artifact confirming the synthetic seed contains no real-PII-shaped data (Namibian ID/mobile-number patterns, email addresses)."
        actions={
          <Button onClick={runAttestation} disabled={attesting}>
            {attesting ? "Running…" : "Run attestation"}
          </Button>
        }
      >
        {!attestation ? (
          <EmptyState
            title="No attestation on record"
            detail="Run one to generate a signed artifact for this org."
          />
        ) : (
          <DataTable
            columns={["Status", "Records scanned", "Findings", "Content hash", "At"]}
            rows={[
              [
                <StatusBadge
                  key="status"
                  status={attestation.passed ? "PASSED" : "FAILED"}
                />,
                String(attestation.records_scanned ?? "—"),
                String(attestation.findings_count ?? "—"),
                (attestation.content_hash || "—").slice(0, 22) + "…",
                attestation.created_at
                  ? new Date(attestation.created_at).toLocaleString()
                  : "—",
              ],
            ]}
          />
        )}
      </Panel>

      <Panel
        title="Sample transactions"
        description="From GET /bank/transactions. Holder names come from metadata, with no merchants join."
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
