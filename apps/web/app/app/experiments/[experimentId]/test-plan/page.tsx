"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../../components/ui";

export default function ExperimentTestPlanPage() {
  const params = useParams();
  const experimentId = String(params?.experimentId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={`Test plan — ${experimentId}`} description="Define and run test scenarios." />
        <Panel title="Test plan">
          <p className="muted">Test scenarios and run history appear here.</p>
        </Panel>
      </div>
    </Suspense>
  );
}