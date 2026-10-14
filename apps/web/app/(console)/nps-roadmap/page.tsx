"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../../lib/api";
import {
  Button,
  Callout,
  CodeBlock,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../../components/ui";

function asRecord(data: unknown): Record<string, unknown> {
  return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
}

type Review = {
  id: string;
  period_label?: string;
  status?: string;
  title?: string;
  hitl_approved?: boolean;
  created_at?: string;
};

export default function NpsRoadmapPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [themes, setThemes] = useState<string[]>([]);
  const [lastResult, setLastResult] = useState<Record<string, unknown> | null>(
    null,
  );

  const refresh = useCallback(async () => {
    setError(null);
    const [r, t] = await Promise.all([
      fetchApi("/nps-roadmap/reviews"),
      fetchApi("/nps-roadmap/themes"),
    ]);
    const rData = asRecord(r.data);
    const tData = asRecord(t.data);
    if (!r.ok) {
      setError(String(rData.error || r.error || "Failed to load reviews"));
      return;
    }
    setReviews((rData.reviews as Review[]) || []);
    setThemes((tData.themes as string[]) || []);
  }, [fetchApi]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function createDraftReview() {
    setError(null);
    const period = new Date().toISOString().slice(0, 7);
    const r = await fetchApi("/nps-roadmap/reviews", {
      method: "POST",
      body: JSON.stringify({
        period_label: `${period}-demo`,
        title: `National Payment System 2030 ritual ${period}`,
        summary: "Sandbox quarterly ritual. Not a Bank of Namibia filing",
        commitments: [
          {
            theme_code: "TRUST_RESILIENCE",
            capability_kind_code: "RESILIENCE",
            title: "Settlement resilience KPI",
            kpi_summary: "Sandbox stub",
          },
          {
            theme_code: "DIGITAL_ENABLEMENT",
            capability_kind_code: "INTEROPERABILITY",
            title: "Rail interoperability check",
            kpi_summary: "Sandbox stub",
          },
          {
            theme_code: "USER_CENTRICITY",
            capability_kind_code: "INCLUSION",
            title: "Inclusion channel coverage",
            kpi_summary: "Sandbox stub",
          },
        ],
      }),
    });
    const data = asRecord(r.data);
    setLastResult(data);
    if (!r.ok) setError(String(data.error || r.error || "Create review failed"));
    await refresh();
  }

  return (
    <>
      <PageHeader
        title="National Payment System 2030 roadmap"
        description="Quarterly roadmap review. Each entry needs INTEROPERABILITY, RESILIENCE and INCLUSION."
        actions={
          <Button variant="ghost" onClick={() => void refresh()}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}

      <Callout title="Sandbox ritual only" tone="info">
        Quarterly reviews are evidence artefacts. They are not a Bank of Namibia
        filing and never auto-licence a participant.
      </Callout>

      <KpiGrid
        items={[
          { label: "Reviews", value: reviews.length, hint: "Quarterly rituals logged" },
          {
            label: "Human-reviewed",
            value: reviews.filter((r) => r.hitl_approved).length,
            hint: "Of total reviews",
          },
          { label: "Themes tracked", value: themes.length },
        ]}
      />

      <Panel title="Themes" description="National Payment System 2030 theme codes this ritual tracks.">
        <ul className="stack">
          {themes.map((t) => (
            <li key={t}>
              <span className="badge badge-neutral">{t}</span>
            </li>
          ))}
          {themes.length === 0 ? <li>No themes loaded yet.</li> : null}
        </ul>
      </Panel>

      <Panel title="Reviews">
        <div style={{ marginBottom: "0.75rem" }}>
          <Button onClick={() => void createDraftReview()}>
            Create draft ritual review
          </Button>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>Period</th>
              <th>Title</th>
              <th>Status</th>
              <th>Human review</th>
            </tr>
          </thead>
          <tbody>
            {reviews.map((row) => (
              <tr key={row.id}>
                <td>{row.period_label}</td>
                <td>{row.title}</td>
                <td>
                  <StatusBadge status={row.status || "—"} />
                </td>
                <td>{row.hitl_approved ? "yes" : "no"}</td>
              </tr>
            ))}
            {reviews.length === 0 ? (
              <tr>
                <td colSpan={4}>No reviews yet</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </Panel>

      {lastResult ? (
        <Panel title="Last result">
          <CodeBlock value={lastResult} />
        </Panel>
      ) : null}
    </>
  );
}
