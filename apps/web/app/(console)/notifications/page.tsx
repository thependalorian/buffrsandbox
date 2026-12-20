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
  Field,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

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
  const [state, setState] = useState<LoadState>("loading");
  const [to, setTo] = useState("ops@buffrsandbox.com");
  const [note, setNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    const r = await fetchApi("/notifications/notifications");
    if (!r.ok) {
      setError(failureMessage(r));
      setRows([]);
      setState("failed");
      return;
    }
    setError(null);
    const data = r.data as { notifications?: Note[] };
    setRows(Array.isArray(data.notifications) ? data.notifications : []);
    setState("ready");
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
        description="The queue of sandbox notifications and their status."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      <Callout title="Queued, never delivered">
        No email, SMS or webhook provider is connected. A notification stays queued in the sandbox database and reaches no one.
      </Callout>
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
        <Field id="to" label="To" required hint="Recorded on the queue row only. Nothing is sent to this address.">
          <input id="to" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
        <Button onClick={send} disabled={!to.trim()}>Queue notification</Button>
      </Panel>

      <Panel title="Inbox / queue">
        <LoadGate state={state} label={copy.workbench.states.loading}>
        {rows.length === 0 ? (
          <EmptyState title="No notifications" />
        ) : (
          <DataTable
            caption="Notification queue"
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
        </LoadGate>
      </Panel>
    </>
  );
}
