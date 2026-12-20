"use client";

import { Suspense } from "react";
import { PageHeader, Panel } from "../../../components/ui";

export default function PlatformOpsPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="Platform operations" description="Compute, provisioning and reliability." />
        <Panel title="Operations">
          <p className="muted">Platform operations console wires to workspace-service and compute plane.</p>
        </Panel>
      </div>
    </Suspense>
  );
}