import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, SplitSection } from "../../components/marketing/visuals";
import { APP_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "Buffr RegLens" };

function RegLensFlow() {
  const steps = [
    {
      num: "01",
      title: "Ask a policy question",
      body: "A case officer enters a question about overlapping mandates, a memorandum topic, or pre-rulemaking checks.",
    },
    {
      num: "02",
      title: "Analysis run",
      body: "RegLens searches the regulatory corpus and drafts findings with source citations attached to each point.",
    },
    {
      num: "03",
      title: "Human review",
      body: "A supervisor approves, refines, or rejects each finding. Nothing publishes on its own.",
    },
    {
      num: "04",
      title: "Use alongside testing",
      body: "Policy work runs in parallel with Test-in-Sandbox. Fintech workspaces keep running while RegLens handles the policy lane.",
    },
  ];

  return (
    <div className="journey-flow" role="img" aria-label="Buffr RegLens workflow">
      {steps.map((step, i) => (
        <div key={step.num} className="journey-step">
          <span className="journey-num">{step.num}</span>
          <strong>{step.title}</strong>
          <p>{step.body}</p>
          {i < steps.length - 1 ? (
            <span className="journey-connector" aria-hidden="true" />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export default function RegLensPage() {
  return (
    <main className="page">
      <PageIntro
        title="Buffr RegLens"
        lead="Policy research built into the Observation Deck. Case officers ask regulatory questions, get citation-backed findings, and sign off before anything enters a supervisory file."
      />

      <img
        className="section-screenshot"
        src="/screenshots/observation-deck.png"
        alt="The Observation Deck showing live KPIs, a by-status breakdown, the case queue, and the Buffr RegLens tab alongside Sandbox observation"
        width={1440}
        height={1038}
        style={{ marginBottom: "1rem" }}
      />

      <SplitSection
        title="What RegLens is for"
        kicker="The Deck watches technical behaviour. RegLens handles the policy lane."
        body={
          <>
            <p>
              Sandbox testing shows what a product does under caps. RegLens helps
              supervisors answer why it fits (or does not fit) against Namibian
              law, guidance notes, memoranda of understanding, and cross-border
              references when a cohort spans more than one mandate.
            </p>
            <p>
              Typical questions cover mobile money and channel overlap between the
              Bank of Namibia and the Communications Regulatory Authority,
              non-bank financial institution products that touch NAMFISA, postal and
              banking intersections at NamPost, or pre-rulemaking checks before a
              new rail goes into supervised testing.
            </p>
          </>
        }
        visual={
          <div className="split-diagram" role="img" aria-label="Deck and RegLens">
            <div className="split-col split-col-muted">
              <p className="split-label">Observation Deck</p>
              <ul>
                <li>Application queue</li>
                <li>Testing Agreement caps</li>
                <li>Breach alerts and audit</li>
                <li>Exit evidence packs</li>
              </ul>
            </div>
            <div className="split-bridge" aria-hidden="true">
              <span />
            </div>
            <div className="split-col split-col-accent">
              <p className="split-label">Buffr RegLens</p>
              <ul>
                <li>Policy question runs</li>
                <li>Citation-backed findings</li>
                <li>Supervisor approve or refine</li>
                <li>Memorandum and sludge reports</li>
              </ul>
            </div>
          </div>
        }
      />

      <section className="section-block">
        <h2>How a run works</h2>
        <RegLensFlow />
      </section>

      <div className="section-block">
        <h2>Who uses it</h2>
        <ul className="prose-list">
          <li>
            Bank of Namibia case officers working payments, open finance, or FinTech
            Innovations cohorts
          </li>
          <li>
            NAMFISA teams on non-bank financial institution sandbox tracks
          </li>
          <li>
            Communications Regulatory Authority staff when postal, unstructured
            supplementary service data, or channel rails sit on the same application
          </li>
          <li>
            Host bank innovation and compliance teams preparing supervisory briefings
          </li>
        </ul>
      </div>

      <div className="section-block">
        <h2>What you get from a finding</h2>
        <p>
          Each finding ties back to a source document with a quoted passage you
          can verify. Supervisors choose fast or exhaustive analysis depth
          depending on the question. Approved findings feed exit packs and policy
          memos. Rejected findings stay in the audit trail for transparency.
        </p>
      </div>

      <div className="section-block">
        <h2>Where it lives in the product</h2>
        <p>
          RegLens opens as a tab on the Observation Deck next to sandbox
          observation and directives. You start a run, review findings, and
          record human decisions in the same place you already watch caps and
          breaches.
        </p>
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/observation`}>
            Open Observation Deck
          </a>
          <Link href="/sandbox/observation">Observation Deck overview</Link>
          <Link href="/for/regulators">For regulators</Link>
        </div>
      </div>
    </main>
  );
}
