"use client";

import { Suspense } from "react";
import { PageHeader, Panel } from "../../../../components/ui";

export default function NewApplicationPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="New application" description="Apply to enter the sandbox programme." />
        <Panel title="Application">
          <p className="muted">Application form wires to the application lifecycle backend.</p>
        </Panel>
      </div>
    </Suspense>
  );
}