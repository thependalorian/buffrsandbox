"use client";

import { Suspense } from "react";
import { PageHeader, Panel, EmptyState } from "../../../components/ui";

export default function NotificationsPage() {
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title="Notifications" description="Updates, decisions and required actions." />
        <Panel title="Notifications">
          <EmptyState title="No notifications" detail="You are up to date." />
        </Panel>
      </div>
    </Suspense>
  );
}