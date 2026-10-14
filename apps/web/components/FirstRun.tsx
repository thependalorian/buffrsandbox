"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useApi } from "../lib/api";
import { Panel, StatusBadge } from "./ui";

type Step = { key: string; label: string; detail: string; href: string; done: boolean };

const SUBMITTED_OR_LATER = ["SUBMITTED", "UNDER_REVIEW", "SELECTED", "TESTING", "REPORTING", "EXITED"];
const TESTING_OR_LATER = ["TESTING", "REPORTING", "EXITED"];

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
      setSteps([
        { key: "apply", label: "Start an application", detail: "Describe the product you want to test. One record serves every supervisor assigned to it.", href: "/apply", done: appList.length > 0 },
        { key: "submit", label: "Submit it with every required item", detail: "Submission stays blocked until each required item has evidence.", href: "/lifecycle", done: appList.some((a) => SUBMITTED_OR_LATER.includes(a.status)) },
        { key: "agreement", label: "Reach a testing agreement", detail: "Your supervisor decides admission and sets the caps. You will see them here.", href: "/lifecycle", done: appList.some((a) => TESTING_OR_LATER.includes(a.status)) },
        { key: "workspace", label: "Open your workspace", detail: "An isolated environment with synthetic data and the reference interfaces.", href: "/workspaces", done: wsList.some((w) => w.status === "READY") },
        { key: "key", label: "Create a sandbox API key", detail: "Scope it to your workspace. It expires on its own and rotates without downtime.", href: "/credentials", done: keyList.some((k) => k.status === "ACTIVE") },
        { key: "faults", label: "Run your first test", detail: "Trigger a timeout, an expired consent or a duplicate request and watch how your product copes. Each run is recorded.", href: "/tpp", done: activityCount > 0 },
        { key: "report", label: "Submit your first report", detail: "Reports draw from the same records your test produced. Late reports show as late.", href: "/lifecycle", done: reportSubmitted },
      ]);
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchApi]);

  if (!steps) return null;
  const next = steps.find((s) => !s.done);
  return (
    <Panel title="Your first run" description="Seven steps from application to first report. The next step is highlighted.">
      <ol className="first-run">
        {steps.map((s) => (
          <li key={s.key} style={{ marginBottom: "0.6rem", fontWeight: next?.key === s.key ? 600 : 400 }}>
            <StatusBadge status={s.done ? "DONE" : next?.key === s.key ? "NEXT" : "TO DO"} />{" "}
            <Link href={s.href}>{s.label}</Link>
            <div style={{ fontSize: "0.85rem", opacity: 0.8 }}>{s.detail}</div>
          </li>
        ))}
      </ol>
    </Panel>
  );
}
