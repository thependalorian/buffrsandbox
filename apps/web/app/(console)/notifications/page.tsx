"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

type Note = {
  id?: string;
  channel?: string;
  template_code?: string;
  to_address?: string;
  subject?: string;
  status?: string;
  created_at?: string;
};

export default function NotificationsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<Note[]>([]);
  const [to, setTo] = useState("ops@buffrsandbox.com");
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetchApi("/notifications/notifications");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setRows([]);
      return;
    }
    setError(null);
    const data = r.data as { notifications?: Note[] };
    setRows(Array.isArray(data.notifications) ? data.notifications : []);
  }, [fetchApi]);

  useEffect(() => {
    load();
  }, [load]);

  async function send() {
    const r = await fetchApi("/notifications/send", {
      method: "POST",
      body: JSON.stringify({
        channel: "EMAIL",
        template: "sla_reminder",
        to,
        subject: "Buffr Sandbox demo",
        payload: { source: "web" },
      }),
    });
    if (!r.ok) {
      setError(r.error || "Send failed");
      return;
    }
    setNote("Queued");
    load();
  }

  return (
    <>
      <PageHeader
        title="Notifications"
        description="notifications table — queue and delivery status."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      {rows.length > 0 ? (
        <KpiGrid
          items={[
            { label: "Total", value: rows.length },
            { label: "Queued", value: rows.filter((n) => (n.status || "QUEUED") === "QUEUED").length },
            { label: "Sent", value: rows.filter((n) => n.status === "SENT").length },
            {
              label: "Channels used",
              value: new Set(rows.map((n) => n.channel).filter(Boolean)).size,
            },
          ]}
        />
      ) : null}

      <Panel title="Send demo">
        <div className="field">
          <label htmlFor="to">To</label>
          <input id="to" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <Button onClick={send}>Queue notification</Button>
      </Panel>

      <Panel title="Inbox / queue">
        {rows.length === 0 ? (
          <EmptyState title="No notifications" />
        ) : (
          <DataTable
            columns={["Channel", "Template", "To", "Status", "At"]}
            rows={rows.map((n) => [
              n.channel || "—",
              n.template_code || "—",
              n.to_address || "—",
              <StatusBadge key={n.id} status={n.status || "QUEUED"} />,
              n.created_at ? new Date(n.created_at).toLocaleString() : "—",
            ])}
          />
        )}
      </Panel>
    </>
  );
}
