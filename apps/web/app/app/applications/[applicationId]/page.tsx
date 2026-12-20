"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../components/ui";

export default function ApplicationDetailPage() {
  const params = useParams();
  const applicationId = String(params?.applicationId ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={`Application ${applicationId}`} description="Status, reviewers and decisions." />
        <Panel title="Application">
          <p className="muted">Application details load once the backend is wired.</p>
        </Panel>
      </div>
    </Suspense>
  );
}