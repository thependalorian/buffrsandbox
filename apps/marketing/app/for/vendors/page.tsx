import type { Metadata } from "next";
import Link from "next/link";
import { JourneyFlow, PageIntro } from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "For vendors" };

export default function ForVendorsPage() {
  return (
    <main className="page">
      <PageIntro
        title="For vendors"
        lead="List your APIs on the marketplace. Earn Test-in-Sandbox invites when banks and fintechs pick your surface."
      />

      <section className="section-block">
        <h2>From listing to scorecard</h2>
        <JourneyFlow />
      </section>

      <div className="section-block">
        <ul className="prose-list">
          <li>Standardised OpenAPI listings</li>
          <li>Scorecards for procurement evidence. Not a licence.</li>
          <li>Same synthetic rails and Deck visibility as other participants</li>
        </ul>
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/marketplace`}>
            List on marketplace
          </a>
          <Link href="/sandbox/marketplace">Marketplace story</Link>
        </div>
      </div>
    </main>
  );
}
