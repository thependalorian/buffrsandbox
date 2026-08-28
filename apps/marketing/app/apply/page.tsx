import type { Metadata } from "next";
import { ApplyFocusCard } from "../../components/ApplyFocusCard";
import { JourneyFlow, PageIntro } from "../../components/marketing/visuals";

export const metadata: Metadata = { title: "Apply" };

export default function ApplyPage() {
  return (
    <main className="page page-apply">
      <PageIntro
        title="Apply"
        lead="You start in the product console. Supervisors decide admission and track. Buffr captures and enforces. We do not auto-licence."
      />
      <JourneyFlow />
      <ApplyFocusCard />
    </main>
  );
}
