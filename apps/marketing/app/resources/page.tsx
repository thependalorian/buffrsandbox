import type { Metadata } from "next";
import Link from "next/link";
import { ApiStackSchematic, PageIntro } from "../../components/marketing/visuals";
import { DOCS_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "Resources" };

export default function ResourcesPage() {
  return (
    <main className="page">
      <PageIntro
        title="Resources"
        lead="Product guides, open-banking roles, and public supervisor links."
      />

      <section className="section-block split-section">
        <div className="split-section-copy">
          <ul className="hub-list">
            <li>
              <Link href="/eligibility">
                <strong>Eligibility and tracks</strong>
                <span>Notification vs Full</span>
              </Link>
            </li>
            <li>
              <Link href="/how-it-works">
                <strong>How it works</strong>
                <span>Discovery through scaling</span>
              </Link>
            </li>
            <li>
              <Link href="/reglens">
                <strong>Buffr RegLens</strong>
                <span>Policy research with citations on the Observation Deck</span>
              </Link>
            </li>
            <li>
              <Link href="/open-banking">
                <strong>Open banking and sandbox rails</strong>
                <span>Roles, unbundled application programming interfaces, National Payment System financial market infrastructure, NAMQR sandbox console</span>
              </Link>
            </li>
            <li>
              <a href={DOCS_URL}>
                <strong>docs.buffrsandbox.com</strong>
                <span>Canonical product documentation</span>
              </a>
            </li>
          </ul>
        </div>
        <ApiStackSchematic />
      </section>

      <div className="section-block">
        <h2>Supervisor public links</h2>
        <ul className="hub-list">
          <li>
            <a href="https://www.bon.com.na/">
              <strong>Bank of Namibia</strong>
              <span>Payments and FinTech Innovations</span>
            </a>
          </li>
          <li>
            <a href="https://www.namfisa.com.na/">
              <strong>NAMFISA</strong>
              <span>Non-bank financial institution supervisory process</span>
            </a>
          </li>
          <li>
            <a href="https://www.cran.na/">
              <strong>Communications Regulatory Authority</strong>
              <span>Information and communications technology sandbox framework in development</span>
            </a>
          </li>
          <li>
            <a href="https://economist.com.na/regulatory-sandboxes-unlocking-namibias-digital-future/">
              <strong>Communications Regulatory Authority on regulatory sandboxes</strong>
              <span>Namibia Economist commentary</span>
            </a>
          </li>
        </ul>
      </div>
    </main>
  );
}
