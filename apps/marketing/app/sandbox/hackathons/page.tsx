import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro } from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "Hackathons" };

export default function HackathonsMarketingPage() {
  return (
    <main className="page">
      <PageIntro
        title="Hackathons"
        lead="Bank-hosted events with teams, judging, and outcomes on the same synthetic rails as workspaces. Optional supervisor visibility when tied to a cohort."
      />

      <div className="section-block">
        <ul className="prose-list">
          <li>Any host bank organisation owns an event</li>
          <li>Multi-round judging with conflict-of-interest guards</li>
          <li>Join-requests, mentors, and surveys for collaboration</li>
        </ul>
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/hackathons`}>
            Open hackathons
          </a>
          <Link href="/sandbox">Sandbox hub</Link>
        </div>
      </div>
    </main>
  );
}
