"use client";

import { Suspense } from "react";
import Link from "next/link";
import { PageHeader, Panel, Button } from "../../components/ui";

export default function ParticipantHomePage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader
          title="Participant home"
          description="Your applications, experiments and workspaces in one place."
        />
        <Panel title="Quick actions" description="Jump into the work that matters.">
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <Link href="/workspaces">
              <Button>Workspaces</Button>
            </Link>
            <Link href="/apply">
              <Button variant="ghost">Applications</Button>
            </Link>
            <Link href="/marketplace">
              <Button variant="ghost">Marketplace</Button>
            </Link>
          </div>
        </Panel>
      </div>
    </Suspense>
  );
}