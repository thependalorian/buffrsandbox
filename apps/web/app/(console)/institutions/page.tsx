"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type Inst = {
  code?: string;
  name?: string;
  pack_slug?: string;
  institution_type?: string;
};

export default function InstitutionsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [institutions, setInstitutions] = useState<Inst[]>([]);
  const [rails, setRails] = useState<
    Array<string | { code?: string; name?: string }>
  >([]);
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const [ir, rr] = await Promise.all([
      fetchApi("/institutions"),
      fetchApi("/institutions/rails"),
    ]);
    if (!ir.ok) {
      setError(ir.error || copy.gatewayDown);
      return;
    }
    setError(null);
    const data = ir.data as { institutions?: Inst[] };
    setInstitutions(Array.isArray(data.institutions) ? data.institutions : []);
    if (rr.ok) {
      const rd = rr.data as {
        rails?: Array<string | { code?: string; name?: string }>;
      };
      setRails(Array.isArray(rd.rails) ? rd.rails : []);
    }
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return institutions;
    return institutions.filter(
      (i) =>
        (i.name || "").toLowerCase().includes(q) ||
        (i.code || "").toLowerCase().includes(q) ||
        (i.pack_slug || "").toLowerCase().includes(q),
    );
  }, [institutions, search]);

  return (
    <>
      <PageHeader
        title="Institutions"
        description="Host institutions by type: banks, the postal bank, and any non-bank hosts (mobile network operators, payment service providers, microfinance institutions, e-money issuers). The type describes the institution, not the product brand."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}

      <KpiGrid
        items={[
          { label: "Institution packs", value: institutions.length },
          {
            label: "Institution types",
            value: new Set(institutions.map((i) => i.institution_type).filter(Boolean))
              .size,
            hint: "Distinct types represented",
          },
          { label: "Rails", value: rails.length, hint: "Available payment rails" },
        ]}
      />

      <Panel title="Rails">
        <p className="muted">
          {rails.length
            ? rails
                .map((r) => (typeof r === "string" ? r : r.code || r.name))
                .join(" · ")
            : "—"}
        </p>
      </Panel>

      <Panel
        title="Institution packs"
        description="Search by code, name, or pack slug."
      >
        <div style={{ maxWidth: "20rem", marginBottom: "0.75rem" }}>
          <Field id="instSearch" label="Search">
            <input
              id="instSearch"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="e.g. FNB, NamPost, retail-bank"
            />
          </Field>
        </div>
        {filtered.length === 0 ? (
          <EmptyState
            title={institutions.length === 0 ? "No institutions" : "No matches"}
            detail={institutions.length === 0 ? undefined : "Try a different search term."}
          />
        ) : (
          <DataTable
            columns={["Code", "Name", "Pack", "Type"]}
            rows={filtered.map((i) => [
              i.code || "—",
              i.name || "—",
              i.pack_slug || "—",
              i.institution_type ? (
                <StatusBadge key={i.code} status={i.institution_type} />
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </Panel>
    </>
  );
}
