"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../../components/ui";

export default function ExperimentControlsPage() {
  const params = useParams();
  const experimentId = String(params?.experimentId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={`Controls — ${experimentId}`} description="Risk controls and conditions." />
        <Panel title="Controls">
          <p className="muted">Controls and conditions appear here.</p>
        </Panel>
      </div>
    </Suspense>
  );
}