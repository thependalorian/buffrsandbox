"use client";

import { PageHeader, Panel } from "../../../components/ui";

export default function SandboxTracksPage() {
  return (
    <>
      <PageHeader title="Digital Sandbox versus Regulatory Sandbox" description="Two tracks with different testing and reporting steps." />
      <Panel title="Digital Sandbox" description="Lighter testing with notification and shorter evidence packs.">
        <p>Use this track for early testing and limited scope.</p>
      </Panel>
      <Panel title="Regulatory Sandbox" description="Full testing agreement, SLA and exit pack.">
        <p>Use this track for governed testing with supervisor oversight.</p>
      </Panel>
    </>
  );
}