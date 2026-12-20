"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../../components/ui";

export default function ExperimentActivityPage() {
  const params = useParams();
  const experimentId = String(params?.experimentId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={`Activity — ${experimentId}`} description="Audit trail and timeline." />
        <Panel title="Activity">
          <p className="muted">Activity timeline appears here.</p>
        </Panel>
      </div>
    </Suspense>
  );
}