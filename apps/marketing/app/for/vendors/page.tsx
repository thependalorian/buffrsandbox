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
        lead="List your APIs on the marketplace. Earn Test-in-Sandbox invites when banks and innovators pick your surface."
      />

      <div className="section-block">
        <p>
          Getting in front of a bank or fintech today usually means a closed
          invite you have to already know someone to get, or a generic
          vendor directory with no way to prove your integration actually
          works. A marketplace listing gives you both: open discovery, and a
          real Test-in-Sandbox run banks and innovators can point to.
        </p>
      </div>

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
