"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import { copy } from "../../../lib/copy";
import { DataTable, EmptyState, ErrorBanner, PageHeader } from "../../../components/ui";
import { failureMessage, LoadGate, type LoadState } from "../../../components/domain";

type Task = { id?: string; title?: string; task_type_code?: string; priority_code?: string; status?: string; due_date?: string };
type Template = { id?: string; template_code?: string; name?: string; status?: string; version?: number };

export default function ComplianceTasksPage() {
  const { fetchApi } = useApi();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<LoadState>("loading");

  const load = useCallback(async () => {
    const [t, r] = await Promise.all([fetchApi("/compliance-tasks/tasks"), fetchApi("/compliance-tasks/templates")]);
    const bad = [t, r].find((x) => !x.ok);
    if (bad) {
      setError(failureMessage(bad));
      setState("failed");
      return;
    }
    setTasks((t.data as { tasks?: Task[] }).tasks ?? []);
    setTemplates((r.data as { templates?: Template[] }).templates ?? []);
    setState("ready");
  }, [fetchApi]);

  useEffect(() => { load(); }, [load]);

  return (
    <>
      <PageHeader title="Compliance tasks" description="Compliance tasks and reporting templates." />
      {error ? <ErrorBanner message={error} /> : null}
      <LoadGate state={state} label={copy.workbench.states.loading}>
        <DataTable caption="Tasks" columns={["Title", "Type", "Priority", "Status", "Due"]} rows={tasks.map((t) => [t.title || "-", t.task_type_code || "-", t.priority_code || "-", t.status || "-", t.due_date || "-"])} />
        {tasks.length === 0 ? <EmptyState title="No tasks" detail="No compliance tasks are registered." /> : null}
        <DataTable caption="Templates" columns={["Code", "Name", "Status", "Version"]} rows={templates.map((t) => [t.template_code || "-", t.name || "-", t.status || "-", String(t.version ?? "-")])} />
        {templates.length === 0 ? <EmptyState title="No templates" detail="No reporting templates are registered." /> : null}
      </LoadGate>
    </>
  );
}