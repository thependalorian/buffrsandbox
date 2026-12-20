"use client";

import { Suspense } from "react";
import { PageHeader, Panel } from "../../../../components/ui";

export default function NewExperimentPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="New experiment" description="Define the scope, owner and success criteria." />
        <Panel title="Experiment details">
          <p className="muted">Experiment creation form wires to the application lifecycle backend.</p>
        </Panel>
      </div>
    </Suspense>
  );
}