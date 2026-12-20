"use client";

import { Suspense } from "react";
import { PageHeader, Panel, EmptyState } from "../../../components/ui";

export default function ResourcesPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader
          title="Learning & resources"
          description="Programme guidance, sector playbooks and technical references."
        />
        <Panel title="Resources">
          <EmptyState title="No resources yet" detail="Resources will appear here once published." />
        </Panel>
      </div>
    </Suspense>
  );
}