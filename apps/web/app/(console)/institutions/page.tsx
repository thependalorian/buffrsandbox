"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  PageHeader,
  StatusBadge,
} from "../../../components/ui";

type Inst = {
  code?: string;
  name?: string;
  pack_slug?: string;
  is_postal_bank?: boolean;
};

export default function InstitutionsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [institutions, setInstitutions] = useState<Inst[]>([]);
  const [rails, setRails] = useState<
    Array<string | { code?: string; name?: string }>
  >([]);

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

  return (
    <>
      <PageHeader
        title="Institutions"
        description="Bank packs including NamPost as a special licensed postal bank — not the product brand."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}

      <div className="panel">
        <h2>Rails</h2>
        <p className="muted">
          {rails.length
            ? rails
                .map((r) => (typeof r === "string" ? r : r.code || r.name))
                .join(" · ")
            : "—"}
        </p>
      </div>

      <div className="panel">
        <h2>Institution packs</h2>
        {institutions.length === 0 ? (
          <EmptyState title="No institutions" />
        ) : (
          <DataTable
            columns={["Code", "Name", "Pack", "Postal bank"]}
            rows={institutions.map((i) => [
              i.code || "—",
              i.name || "—",
              i.pack_slug || "—",
              i.is_postal_bank ? (
                <StatusBadge key={i.code} status="POSTAL" />
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </div>
    </>
  );
}
