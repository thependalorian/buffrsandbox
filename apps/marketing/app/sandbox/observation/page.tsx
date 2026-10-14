import type { Metadata } from "next";
import Link from "next/link";
import {
  Breadcrumb,
  PageIntro,
  SupervisorPlatformMap,
  TrustPills,
} from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "Observation Deck" };

export default function ObservationMarketingPage() {
  return (
    <main className="page">
      <Breadcrumb trail={[{ href: "/sandbox", label: "Sandbox" }, { label: "Observation Deck" }]} />
      <PageIntro
        title="Observation Deck"
        lead="Live supervisory visibility for the Bank of Namibia, NAMFISA, and the Communications Regulatory Authority. Caps, breach alerts, multi-supervisor rows, and exit evidence in one place."
      />

      <img
        className="section-screenshot"
        src="/screenshots/observation-deck.png"
        alt="The Observation Deck showing live KPIs, a by-status breakdown, and the case queue with real applications and status badges"
        width={1440}
        height={1038}
        style={{ marginBottom: "1rem" }}
      />

      <section className="section-block split-section">
        <div className="split-section-copy">
          <h2>Sandbox observation</h2>
          <p>
            Case officers see assigned applications, Testing Agreement caps,
            activity, and breaches. Each supervisor row keeps an independent
            approval path so decisions stay separate even when mandates overlap.
          </p>
        </div>
        <SupervisorPlatformMap />
      </section>

      <div className="section-block">
        <h2>Buffr RegLens on the same Deck</h2>
        <p>
          RegLens handles policy questions with citation-backed findings.
          Supervisors approve, refine, or reject before anything enters a
          supervisory file. Fintech workspaces keep running while RegLens works
          the policy lane.
        </p>
        <TrustPills
          items={[
            "Human review before publish",
            "Citation-backed findings",
            "Memorandum topic reports",
          ]}
        />
        <div className="link-row" style={{ marginTop: "1rem" }}>
          <Link href="/reglens">Buffr RegLens overview</Link>
        </div>
      </div>

      <div className="section-block">
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/observation`}>
            Open the Deck
          </a>
          <Link href="/for/regulators">For regulators</Link>
          <Link href="/sandbox">Sandbox hub</Link>
        </div>
      </div>
    </main>
  );
}
