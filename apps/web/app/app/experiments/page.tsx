"use client";

import { Suspense } from "react";
import { PageHeader, Panel, EmptyState, Button } from "../../../components/ui";
import Link from "next/link";

export default function ExperimentsPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader
          title="Experiments"
          description="Your approved and in-progress sandbox experiments."
          actions={
            <Link href="/app/experiments/new">
              <Button>New experiment</Button>
            </Link>
          }
        />
        <Panel title="Experiments">
          <EmptyState
            title="No experiments yet"
            detail="Create an experiment to start building and testing."
          />
        </Panel>
      </div>
    </Suspense>
  );
}