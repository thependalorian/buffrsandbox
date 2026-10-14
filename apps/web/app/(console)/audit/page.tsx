"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { downloadCsv } from "../../../lib/csv";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  Field,
  FormRow,
  KpiGrid,
  PageHeader,
  Panel,
} from "../../../components/ui";

// Real date-range filter + offset pagination (docs/DESIGN_SYSTEM.md Section 6
// Phase 1, closed 2026-09-09) -- researched against common audit-log UI
// convention (date-range filter alongside event/user/source filters, a
// paginated table, page size capped at 100) before building. Backend now
// supports `from`/`to`/`limit`/`offset` on GET /audit/events -- see
// apps/audit-service/src/main.ts. The `.field` divs this page used to
// hand-roll are folded into the shared `Field` primitive in the same change.

type Evt = {
  id?: string;
  event_type?: string;
  resource_type?: string;
  resource_id?: string;
  created_at?: string;
};

const PAGE_SIZE = 50;

export default function AuditPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<Evt[]>([]);
  const [total, setTotal] = useState(0);
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(0);
  const [knownTypes, setKnownTypes] = useState<string[]>([]);

  const load = useCallback(async () => {
    const params = new URLSearchParams();
    if (typeFilter !== "ALL") params.set("event_type", typeFilter);
    if (fromDate) params.set("from", new Date(fromDate).toISOString());
    if (toDate) params.set("to", new Date(toDate).toISOString());
    params.set("limit", String(PAGE_SIZE));
    params.set("offset", String(page * PAGE_SIZE));
    const r = await fetchApi(`/audit/events?${params.toString()}`);
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setEvents([]);
      return;
    }
    setError(null);
    const data = r.data as { events?: Evt[]; total?: number };
    const rows = Array.isArray(data.events) ? data.events : [];
    setEvents(rows);
    setTotal(data.total ?? rows.length);
    setKnownTypes((prev) =>
      Array.from(new Set([...prev, ...rows.map((e) => e.event_type).filter(Boolean)])).sort() as string[],
    );
  }, [fetchApi, typeFilter, fromDate, toDate, page]);

  useEffect(() => {
    load();
  }, [load]);

  function resetToFirstPage() {
    setPage(0);
  }

  function exportCsv() {
    downloadCsv(
      `audit-events-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Type", "Resource", "Resource id", "At"],
      events.map((e) => [
        e.event_type || "",
        e.resource_type || "",
        e.resource_id || "",
        e.created_at || "",
      ]),
    );
  }

  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <PageHeader
        title="Audit trail"
        description="Append-only record of sandbox actions, kept for 7 years."
        actions={
          <div className="page-header-actions">
            <Button variant="ghost" onClick={load}>
              Refresh
            </Button>
            <Button variant="ghost" onClick={exportCsv} disabled={events.length === 0}>
              Export CSV
            </Button>
          </div>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}

      <FormRow columns={2}>
        <Field id="typeFilter" label="Event type">
          <select
            id="typeFilter"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              resetToFirstPage();
            }}
          >
            <option value="ALL">All types</option>
            {knownTypes.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </Field>
        <Field id="dateRange" label="Date range">
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <input
              type="date"
              aria-label="From date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                resetToFirstPage();
              }}
            />
            <span>to</span>
            <input
              type="date"
              aria-label="To date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                resetToFirstPage();
              }}
            />
          </div>
        </Field>
      </FormRow>

      <KpiGrid
        items={[
          { label: "Total matching", value: total, hint: "Current filter" },
          { label: "This page", value: events.length, hint: `Page ${page + 1} of ${pageCount}` },
          {
            label: "Most recent",
            value: events[0]?.event_type || "—",
            hint: events[0]?.created_at ? new Date(events[0].created_at).toLocaleString() : undefined,
          },
        ]}
      />

      <Panel
        title="Events"
        actions={
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <Button
              variant="ghost"
              disabled={page === 0}
              onClick={() => setPage((p) => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <Button
              variant="ghost"
              disabled={page + 1 >= pageCount}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        }
      >
        {events.length === 0 ? (
          <EmptyState title="No audit events" detail="Try widening the date range or clearing the event-type filter." />
        ) : (
          <DataTable
            columns={["Type", "Resource", "Resource id", "At"]}
            rows={events.map((e) => [
              e.event_type || "—",
              e.resource_type || "—",
              e.resource_id || "—",
              e.created_at ? new Date(e.created_at).toLocaleString() : "—",
            ])}
          />
        )}
      </Panel>
    </>
  );
}
