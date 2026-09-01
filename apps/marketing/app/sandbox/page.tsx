import type { Metadata } from "next";
import Link from "next/link";
import {
  ApiStackSchematic,
  PageIntro,
  TrustPills,
  WorkspaceSchematic,
} from "../../components/marketing/visuals";
import { APP_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "The Sandbox" };

export default function SandboxHubPage() {
  return (
    <main className="page">
      <PageIntro
        title="The Sandbox"
        lead="Shared digital testing for banks, fintechs, and supervisors at the Bank of Namibia, NAMFISA, and the Communications Regulatory Authority of Namibia. Workspaces, synthetic data, marketplace, Observation Deck, and reference services in one place."
      />

      <nav className="link-row" aria-label="On this page">
        <a href="#digital-sandbox">Workspaces</a>
        <a href="#synthetic-data">Synthetic data</a>
        <a href="#marketplace">Marketplace</a>
        <a href="#observation-deck">Observation Deck</a>
        <a href="#reglens">Buffr RegLens</a>
        <a href="#hackathons">Hackathons</a>
        <a href="#open-banking">Open banking</a>
        <a href="#trust">Digital trust</a>
      </nav>

      <section className="section-block split-section">
        <div className="split-section-copy">
          <h2>Inside the console</h2>
          <p className="section-kicker">A real screenshot, not a mockup.</p>
          <p>
            Each persona lands on a home screen scoped to their role, with
            gateway health and the primary actions for that role up front.
            Everything below is the same console your team logs into.
          </p>
          <div className="link-row">
            <a href={`${APP_URL}`}>Open the console</a>
          </div>
        </div>
        <img
          className="section-screenshot"
          src="/screenshots/console-home.jpg"
          alt="Buffr Sandbox console home screen showing gateway health and primary paths for the fintech persona"
          width={1483}
          height={829}
        />
      </section>

      <section id="digital-sandbox" className="section-block split-section">
        <div className="split-section-copy">
          <h2>Digital Sandbox</h2>
          <p className="section-kicker">Isolated environments scoped by organisation.</p>
          <p>
            Host banks invite fintechs into governed workspaces. Each environment
            provisions against Namibian packs and reference services. Caps and
            activity stay visible on the Observation Deck until you destroy the
            workspace.
          </p>
          <div className="link-row">
            <Link href="/sandbox/digital">Depth</Link>
            <a href={`${APP_URL}/workspaces`}>Open workspaces</a>
          </div>
        </div>
        <WorkspaceSchematic />
      </section>

      <section id="synthetic-data" className="section-block">
        <h2>Synthetic data</h2>
        <p className="section-kicker">Five Namibian institution packs with realistic product shapes.</p>
        <p>
          Customers, accounts, and merchants you can exercise in integration tests.
          Fault-injection personas help you rehearse timeouts and expired consent.
          The catalog comes from the synthetic data service. Sample transactions
          come from the bank simulator.
        </p>
        <div className="link-row">
          <Link href="/sandbox/data">Depth</Link>
          <a href={`${APP_URL}/data`}>Browse data</a>
        </div>
      </section>

      <section id="marketplace" className="section-block">
        <h2>Marketplace</h2>
        <p className="section-kicker">Find vendors. Invite tests. Keep scorecards.</p>
        <p>
          Listings, Test in Sandbox invites, and vendor scorecards feed
          procurement evidence for host banks choosing who to take forward.
        </p>
        <div className="link-row">
          <Link href="/sandbox/marketplace">Depth</Link>
          <a href={`${APP_URL}/marketplace`}>Open marketplace</a>
        </div>
      </section>

      <section id="observation-deck" className="section-block">
        <h2>Observation Deck</h2>
        <p className="section-kicker">Live supervisory visibility on every assigned application.</p>
        <p>
          Case officers see Testing Agreement caps, breach alerts, and activity
          across supervisor rows. Each regulator keeps an independent approval
          path. Exit packs collect evidence for onward licensing or procurement
          decisions.
        </p>
        <div className="link-row">
          <Link href="/sandbox/observation">Depth</Link>
          <a href={`${APP_URL}/observation`}>Open the Deck</a>
        </div>
      </section>

      <section id="reglens" className="section-block">
        <h2>Buffr RegLens</h2>
        <p className="section-kicker">Citation-backed policy research on the same Deck.</p>
        <p>
          RegLens answers regulatory questions with quoted sources. Supervisors
          approve, refine, or reject each finding before it enters a file.
          Policy work runs alongside Test-in-Sandbox without slowing fintech
          workspaces.
        </p>
        <div className="link-row">
          <Link href="/reglens">RegLens overview</Link>
          <a href={`${APP_URL}/observation`}>Open in app</a>
        </div>
      </section>

      <section id="hackathons" className="section-block">
        <h2>Buffr HQ</h2>
        <p className="section-kicker">A separate hackathon platform, hosted your own way.</p>
        <p>
          Any host bank, fintech, vendor, or independent organiser can run an
          event in a tiled virtual venue with proximity video and voice, team
          formation, submissions, and judging. Buffr HQ is its own platform —
          the hosting organisation sets the theme, criteria, and prizes.
        </p>
        <div className="link-row">
          <Link href="/hackathons">Buffr HQ overview</Link>
          <a href={`${APP_URL}/hackathons`}>Open Buffr HQ</a>
        </div>
      </section>

      <section id="open-banking" className="section-block split-section">
        <div className="split-section-copy">
          <h2>Open banking</h2>
          <p className="section-kicker">Account information, payment initiation, funds confirmation, and payee verification on shared consent.</p>
          <p>
            OAuth with proof key for code exchange first. Mock account providers
            for all five Namibian packs. Walk the full consent-to-payment path
            before you touch a host bank integration.
          </p>
          <div className="link-row">
            <Link href="/open-banking">Depth</Link>
            <a href={`${APP_URL}/tpp`}>Third-party provider portal</a>
          </div>
        </div>
        <ApiStackSchematic />
      </section>

      <section className="section-block">
        <h2>NAMQR sandbox console</h2>
        <p className="section-kicker">Payee-presented quick response testing against Bank of Namibia NAMQR Code Standards.</p>
        <p>
          Build a quick response payload, add an optional signed payload, run
          structure and checksum checks, then post a bank debit through the
          sandbox bank service. The product console walks every step.
        </p>
        <div className="link-row">
          <a href={`${APP_URL}/namqr`}>Open NAMQR console</a>
          <Link href="/open-banking">Open banking depth</Link>
        </div>
      </section>

      <section id="trust" className="section-block">
        <h2>Digital trust and network sandboxes</h2>
        <p className="section-kicker">
          A third-party provider check plus Namibia&apos;s Electronic
          Transactions Act trust chain, an ATM and Video Teller Machine
          network, and Communications Regulatory Authority Universal Service
          Fund tracking.
        </p>
        <p>
          Before a third-party provider calls open banking or payment
          initiation, a regulatory-status check confirms the provider is
          authorised. An unauthorised call gets a real rejection, not a
          quiet warning. Alongside that, a certificate service provider
          accreditation, digital certificate, and electronic signature chain
          mirrors Chapter 5 of the Electronic Transactions Act: accreditation
          first, then certificate issuance, then signature verification.
          Separately, an ATM, Video Teller Machine, and blockchain-ATM network
          sandbox exercises cash withdrawal and deposit legs against synthetic
          accounts, and a Universal Service Fund console tracks tower rollout,
          subsidy disbursement, and coverage gaps the way the Communications
          Regulatory Authority would.
        </p>
        <TrustPills
          items={[
            "Third-party provider status gate",
            "Certificate service provider accreditation",
            "Digital certificates and electronic signatures",
            "ATM and Universal Service Fund sandboxes",
          ]}
        />
        <div className="link-row">
          <Link href="/for/regulators">For regulators</Link>
          <Link href="/open-banking">Open banking</Link>
        </div>
      </section>

      <section className="section-block split-section">
        <div className="split-section-copy">
          <h2>Distributed ledger, machine learning, and tokenisation sandboxes</h2>
          <p className="section-kicker">Innovation consoles on the same platform.</p>
          <p>
            Distributed ledger sessions spin up an append-only chain with a genesis
            block and blocks you append later. Machine learning sessions run a
            fixed scoring pipeline and keep run history. Tokenisation covers
            draft assets, activation, and mint execution. Global Financial
            Innovation Network share records export cross-border evidence through
            the regulator service.
          </p>
          <TrustPills
            items={[
              "Ledger chain console",
              "Machine learning notebook runs",
              "Tokenisation mints",
              "Cross-border share records",
            ]}
          />
          <div className="link-row">
            <a href={`${APP_URL}/dlt`}>Ledger console</a>
            <a href={`${APP_URL}/ml`}>Machine learning console</a>
            <a href={`${APP_URL}/tokenisation`}>Tokenisation</a>
            <Link href="/how-it-works">How it works</Link>
          </div>
        </div>
        <ApiStackSchematic />
      </section>

      <section className="section-block">
        <div className="link-row">
          <Link href="/eligibility">Eligibility</Link>
          <a className="btn btn-primary" href={`${APP_URL}/apply`}>
            Apply
          </a>
        </div>
      </section>
    </main>
  );
}
