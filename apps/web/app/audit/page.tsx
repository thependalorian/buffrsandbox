"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../lib/api";
import { copy } from "../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Panel,
} from "../../components/ui";

type Evt = {
  id?: string;
  event_type?: string;
  resource_type?: string;
  resource_id?: string;
  created_at?: string;
};

export default function AuditPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [events, setEvents] = useState<Evt[]>([]);

  const load = useCallback(async () => {
    const r = await fetchApi("/audit/events");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setEvents([]);
      return;
    }
    setError(null);
    const data = r.data as { events?: Evt[] };
    setEvents(Array.isArray(data.events) ? data.events : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <PageHeader
        title="Audit trail"
        description="audit_events — append-only, 7-year retention posture."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      <Panel title="Recent events">
        {events.length === 0 ? (
          <EmptyState title="No audit events" />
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
