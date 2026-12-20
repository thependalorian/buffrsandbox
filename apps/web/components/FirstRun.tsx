"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApi } from "../lib/api";
import { copy } from "../lib/copy";
import { Panel, StatusBadge } from "./ui";

type Step = { key: string; label: string; detail: string; href: string; done: boolean };

const SUBMITTED_OR_LATER = ["SUBMITTED", "UNDER_REVIEW", "SELECTED", "TESTING", "REPORTING", "EXITED"];
const TESTING_OR_LATER = ["TESTING", "REPORTING", "EXITED"];

function stepStatus(done: boolean, isNext: boolean): string {
  if (done) return copy.primitives.firstRun.done;
  return isNext ? copy.primitives.firstRun.next : copy.primitives.firstRun.todo;
}

// A guided first run for a firm. Every step reads live state, so it ticks itself as the firm
// does the work, and the first step not done is the one to take next.
export function FirstRun() {
  const { fetchApi } = useApi();
  const [steps, setSteps] = useState<Step[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [apps, ws, keys] = await Promise.all([
        fetchApi("/lifecycle/applications"),
        fetchApi("/workspaces"),
        fetchApi("/identity/api-keys"),
      ]);
      if (cancelled) return;
      const appList = ((apps.data || {}) as { applications?: Array<{ id: string; status: string }> }).applications || [];
      const testing = appList.find((a) => TESTING_OR_LATER.includes(a.status));
      let activityCount = 0;
      let reportSubmitted = false;
      if (testing) {
        const [act, reps] = await Promise.all([
          fetchApi(`/lifecycle/applications/${testing.id}/activity-summary`),
          fetchApi(`/lifecycle/applications/${testing.id}/progress-reports`),
        ]);
        activityCount = Number(((act.data || {}) as { activity_count?: number }).activity_count || 0);
        reportSubmitted = (((reps.data || {}) as { reports?: Array<{ status: string }> }).reports || []).some((r) => ["SUBMITTED", "ACCEPTED"].includes(r.status));
      }
      const wsList = ((ws.data || {}) as { workspaces?: Array<{ status: string }> }).workspaces || [];
      const keyList = ((keys.data || {}) as { api_keys?: Array<{ status: string }> }).api_keys || [];
      const t = copy.primitives.firstRun;
      setSteps([
        { key: "apply", ...t.apply, href: "/apply", done: appList.length > 0 },
        { key: "submit", ...t.submit, href: "/lifecycle", done: appList.some((a) => SUBMITTED_OR_LATER.includes(a.status)) },
        { key: "agreement", ...t.agreement, href: "/lifecycle", done: appList.some((a) => TESTING_OR_LATER.includes(a.status)) },
        { key: "workspace", ...t.workspace, href: "/workspaces", done: wsList.some((w) => w.status === "READY") },
        { key: "key", ...t.key, href: "/credentials", done: keyList.some((k) => k.status === "ACTIVE") },
        { key: "faults", ...t.faults, href: "/tpp", done: activityCount > 0 },
        { key: "report", ...t.report, href: "/lifecycle", done: reportSubmitted },
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchApi]);

  if (!steps) return null;
  const next = steps.find((s) => !s.done);
  return (
    <Panel title={copy.primitives.firstRun.title} description={copy.primitives.firstRun.description}>
      <ol className="first-run">
        {steps.map((s) => (
          <li key={s.key} className={next?.key === s.key ? "first-run-next" : undefined}>
            <StatusBadge status={stepStatus(s.done, next?.key === s.key)} />{" "}
            <Link href={s.href}>{s.label}</Link>
            <div className="first-run-detail">{s.detail}</div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
