"use client";

import { Suspense } from "react";
import { PageHeader, Panel } from "../../../../components/ui";

export default function ProfileSettingsPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="Profile" description="Your personal details and preferences." />
        <Panel title="Profile">
          <p className="muted">Profile management wires to identity-service.</p>
        </Panel>
      </div>
    </Suspense>
  );
}