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
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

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
    Array<{
      slug?: string;
      rows?: number;
      name?: string;
      version?: string | null;
      provenance?: string | null;
      workspace_scope?: string | null;
      scenarios?: string[];
      limitations?: string[];
      export_allowed?: boolean;
      connection_mode?: string;
    }>
  >([]);
  const [catalogMode, setCatalogMode] = useState<string | null>(null);
  const [txs, setTxs] = useState<Array<Record<string, unknown>>>([]);
  const [attestation, setAttestation] = useState<PiiAttestation | null>(null);
  const [attesting, setAttesting] = useState(false);
  const [catalogState, setCatalogState] = useState<LoadState>("loading");
  const [txState, setTxState] = useState<LoadState>("loading");
  const [attestState, setAttestState] = useState<LoadState>("loading");

  const loadCatalog = useCallback(async () => {
    const r = await fetchApi("/synthetic/catalog");
    if (!r.ok) {
      setError(failureMessage(r));
      setDatasets([]);
      setCatalogState("failed");
      return;
    }
    setError(null);
    const data = r.data as {
      datasets?: Array<{
        slug?: string;
        rows?: number;
        name?: string;
        version?: string | null;
        provenance?: string | null;
      }>;
      connection_mode?: string;
    };
    setDatasets(Array.isArray(data.datasets) ? data.datasets : []);
    setCatalogMode(data.connection_mode || null);
    setCatalogState("ready");
  }, [fetchApi]);

  const loadTx = useCallback(async () => {
    const r = await fetchApi("/bank/transactions?limit=10");
    if (!r.ok) {
      setError(failureMessage(r));
      setTxs([]);
      setTxState("failed");
      return;
    }
    const data = r.data as { data?: Array<Record<string, unknown>> };
    setTxs(Array.isArray(data.data) ? data.data : []);
    setTxState("ready");
  }, [fetchApi]);

  const loadAttestation = useCallback(async () => {
    const r = await fetchApi("/synthetic/pii-attestation/latest");
    if (!r.ok) {
      setAttestState("failed");
      return;
    }
    setAttestState("ready");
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
            value: catalogState === "ready" ? datasets.length : copy.workbench.states.notLoaded,
            hint: "Catalog entries",
          },
          {
            label: "Sample txs",
            value: txState === "ready" ? txs.length : copy.workbench.states.notLoaded,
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
        description={
          catalogMode
            ? `Synthetic Namibian datasets. Connection mode: ${catalogMode} (Buffr simulation only).`
            : "Synthetic Namibian datasets available to workspaces."
        }
        actions={
          <Link href="/workspaces" className="btn btn-primary">
            Provision a workspace
          </Link>
        }
      >
        <LoadGate state={catalogState} label={copy.workbench.states.loading}>
          {datasets.length === 0 ? (
            <EmptyState title="No datasets" />
          ) : (
            <DataTable
              caption="Synthetic datasets"
              columns={["Name", "Slug", "Version", "Provenance", "Scope", "Export", "Scenarios", "Rows"]}
              rows={datasets.map((d) => [
                d.name || d.slug || copy.workbench.ledger.notRecorded,
                d.slug || copy.workbench.ledger.notRecorded,
                d.version || copy.workbench.ledger.notRecorded,
                d.provenance || copy.workbench.ledger.notRecorded,
                d.workspace_scope || copy.workbench.ledger.notRecorded,
                d.export_allowed === true ? "allowed" : "refused",
                Array.isArray(d.scenarios) && d.scenarios.length > 0
                  ? d.scenarios.join(", ")
                  : copy.workbench.ledger.notRecorded,
                String(d.rows ?? copy.workbench.ledger.notRecorded),
              ])}
            />
          )}
        </LoadGate>
      </Panel>

      <Panel
        title="PII attestation (D35/D36)"
        description="A signed record of one scan of the synthetic seed for real-PII-shaped data such as Namibian ID and mobile-number patterns and email addresses. It is evidence of that scan only. It is not a certification and no supervisor endorses it."
        actions={
          <Button onClick={runAttestation} disabled={attesting}>
            {attesting ? "Running…" : "Run attestation"}
          </Button>
        }
      >
        {attestState === "failed" && !attestation ? (
          <EmptyState title={copy.workbench.states.unavailableShort} detail="The latest attestation did not load. Run one to record a new result." />
        ) : !attestation ? (
          <EmptyState
            title="No attestation on record"
            detail="Run one to generate a signed artifact for this org."
          />
        ) : (
          <DataTable
            caption="Latest PII attestation"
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
        <LoadGate state={txState} label={copy.workbench.states.loading}>
          {txs.length === 0 ? (
            <EmptyState title="No transactions" />
          ) : (
            <DataTable
              caption="Sample transactions"
              columns={["ID", "Amount", "Currency", "Status"]}
              rows={txs.map((t) => [
                String(t.id),
                String(t.amount ?? copy.workbench.ledger.notRecorded),
                String(t.currency_code || copy.workbench.ledger.notRecorded),
                String(t.status || copy.workbench.ledger.notRecorded),
              ])}
            />
          )}
        </LoadGate>
      </Panel>
    </>
  );
}
