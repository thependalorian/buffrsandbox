import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumb, PageIntro, SplitSection } from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "Synthetic data" };

export default function SyntheticDataPage() {
  return (
    <main className="page">
      <Breadcrumb trail={[{ href: "/sandbox", label: "Sandbox" }, { label: "Synthetic data" }]} />
      <PageIntro
        title="Synthetic data"
        lead="Namibian bank product packs built for testing. Customers, accounts, and merchants shaped like real products without touching live cores."
      />

      <SplitSection
        title="What is in the library"
        body={
          <ul className="prose-list">
            <li>First National Bank, Standard Bank, Bank Windhoek, Nedbank, NamPost</li>
            <li>Retail, transactional, business, and specialty product lines</li>
            <li>Fault-injection personas for timeout and consent-expired tests</li>
          </ul>
        }
        visual={
          <div className="stack-schematic">
            <div className="stack-layer">
              <span className="stack-layer-label">Browse catalog</span>
              <div className="stack-codes">
                <span className="stack-chip">Institution packs</span>
                <span className="stack-chip">Product lines</span>
              </div>
            </div>
            <div className="stack-layer">
              <span className="stack-layer-label">Sample activity</span>
              <div className="stack-codes">
                <span className="stack-chip">Transactions</span>
                <span className="stack-chip">Balances</span>
              </div>
            </div>
            <div className="stack-layer">
              <span className="stack-layer-label">Wire into testing</span>
              <div className="stack-codes">
                <span className="stack-chip">Account information</span>
                <span className="stack-chip">Payment flows</span>
              </div>
            </div>
          </div>
        }
      />

      <div className="section-block">
        <p>
          Catalog and bank reads are separate services on purpose. You pull
          datasets from the synthetic library, sample transactions from the bank
          simulator, then connect account information in a workspace against the
          same accounts.
        </p>
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/data`}>
            Browse in app
          </a>
          <Link href="/sandbox">Sandbox hub</Link>
        </div>
      </div>
    </main>
  );
}
