"use client";

import { PageHeader } from "../../../components/ui";

export default function ResponsibleAiPage() {
  return (
    <>
      <PageHeader title="Responsible AI governance principles" description="Principles for AI-assisted regulatory and sandbox services." />
      <ul>
        <li>Human approval is required before publishing AI-generated findings.</li>
        <li>AI outputs are distinguishable from human-authored content.</li>
        <li>Quality metrics and bias audits are recorded for each run.</li>
        <li>Limitations and model behaviour are documented.</li>
        <li>Synthetic data only; no real participant data is used without approval.</li>
      </ul>
    </>
  );
}
