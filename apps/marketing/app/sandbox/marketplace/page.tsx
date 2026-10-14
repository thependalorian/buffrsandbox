import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, JourneyFlow, PageIntro } from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "Marketplace" };

export default function MarketplaceMarketingPage() {
  return (
    <main className="page">
      <Breadcrumb trail={[{ href: "/sandbox", label: "Sandbox" }, { label: "Marketplace" }]} />
      <PageIntro
        title="Marketplace"
        lead="You discover vendors, invite Test in Sandbox, and capture scorecards. Procurement evidence without opening production."
      />

      <section className="section-block">
        <h2>How a listing becomes a test</h2>
        <JourneyFlow />
      </section>

      <div className="section-block">
        <ul className="prose-list">
          <li>Vendors publish OpenAPI surfaces and capability notes</li>
          <li>Banks and innovators invite Test in Sandbox into a workspace</li>
          <li>Scorecards feed scaling and exit packs. Not a licence grant.</li>
        </ul>
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/marketplace`}>
            Open marketplace
          </a>
          <Link href="/for/vendors">For vendors</Link>
          <Link href="/sandbox">Sandbox hub</Link>
        </div>
      </div>
    </main>
  );
}
