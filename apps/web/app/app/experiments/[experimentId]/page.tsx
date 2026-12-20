"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel, EmptyState } from "../../../../components/ui";

export default function ExperimentOverviewPage() {
  const params = useParams();
  const experimentId = String(params?.experimentId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader
          title={`Experiment ${experimentId}`}
          description="Overview, status and next actions."
        />
        <Panel title="Overview">
          <EmptyState
            title="No experiment data yet"
            detail="Experiment details load once the backend is wired."
          />
        </Panel>
      </div>
    </Suspense>
  );
}