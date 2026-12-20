"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../../components/ui";

export default function ExperimentBuildPage() {
  const params = useParams();
  const experimentId = String(params?.experimentId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={`Build — ${experimentId}`} description="Workspace, IDE and notebook launch." />
        <Panel title="Build environment">
          <p className="muted">Launches the approved workspace for this experiment.</p>
        </Panel>
      </div>
    </Suspense>
  );
}