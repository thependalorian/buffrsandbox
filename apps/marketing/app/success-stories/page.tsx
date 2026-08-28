import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "../../components/marketing/visuals";

export const metadata: Metadata = { title: "Success stories" };

export default function SuccessStoriesPage() {
  return (
    <main className="page">
      <PageIntro
        title="Success stories"
        lead="Cohort narratives publish only after supervisors and firms clear them. We do not invent logos or quotes."
      />
      <p className="empty-note">No regulator-cleared stories yet.</p>
      <div className="link-row" style={{ marginTop: "1.5rem" }}>
        <Link href="/for/regulators">For regulators</Link>
        <Link href="/apply">Apply</Link>
      </div>
    </main>
  );
}
