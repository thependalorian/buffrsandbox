"use client";

import { Suspense } from "react";
import { PageHeader, Panel } from "../../../../components/ui";

export default function OrganisationSettingsPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="Organisation" description="Manage your organisation's participation." />
        <Panel title="Organisation">
          <p className="muted">Organisation management wires to identity-service.</p>
        </Panel>
      </div>
    </Suspense>
  );
}