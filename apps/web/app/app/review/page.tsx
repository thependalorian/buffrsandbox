"use client";

import { Suspense } from "react";
import { PageHeader, Panel, EmptyState } from "../../../components/ui";

export default function ReviewQueuePage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="Review queue" description="Assigned cases awaiting assessment." />
        <Panel title="Assigned cases">
          <EmptyState title="No cases assigned" detail="Cases appear when assigned to you." />
        </Panel>
      </div>
    </Suspense>
  );
}