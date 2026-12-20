"use client";

import { Suspense } from "react";
import { PageHeader, Panel, EmptyState } from "../../../components/ui";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader
          title="Applications"
          description="Track your sandbox applications from draft to decision."
        />
        <Panel title="Your applications">
          <EmptyState
            title="No applications yet"
            detail="Start an application to enter the sandbox programme."
          />
        </Panel>
      </div>
    </Suspense>
  );
}