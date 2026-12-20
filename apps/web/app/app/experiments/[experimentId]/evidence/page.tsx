"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../../components/ui";

export default function ExperimentEvidencePage() {
  const params = useParams();
  const experimentId = String(params?.experimentId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={`Evidence — ${experimentId}`} description="Artefacts and records linked to this experiment." />
        <Panel title="Evidence">
          <p className="muted">Evidence items appear here.</p>
        </Panel>
      </div>
    </Suspense>
  );
}