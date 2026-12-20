"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PageHeader, Panel } from "../../../../components/ui";

export default function ResourceDetailPage() {
  const params = useParams();
  const slug = String(params?.resourceSlug ?? "");
  return (
    <Suspense fallback={null}>
      <div style={{ padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
        <PageHeader title={slug} description="Resource content." />
        <Panel title="Resource">
          <p className="muted">Content loads once published.</p>
        </Panel>
      </div>
    </Suspense>
  );
}