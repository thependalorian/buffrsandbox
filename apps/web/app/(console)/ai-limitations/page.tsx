"use client";

import { PageHeader } from "../../../components/ui";

export default function AiLimitationsPage() {
  return (
    <>
      <PageHeader title="AI limitations and quality metrics" description="Documented limits for AI-assisted services." />
      <ul>
        <li>AI findings require human approval before publication.</li>
        <li>Quality metrics are recorded per run.</li>
        <li>Bias audit results are stored and reviewable.</li>
        <li>Models operate on synthetic data only.</li>
        <li>Outputs may require manual verification.</li>
      </ul>
    </>
  );
}
