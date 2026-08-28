import type { Metadata } from "next";
import Link from "next/link";
import {
  JourneyFlow,
  PageIntro,
  ProcessPlatformSplit,
  SplitSection,
} from "../../components/marketing/visuals";
import { APP_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "How it works" };

export default function HowItWorksPage() {
  return (
    <main className="page">
      <PageIntro
        title="How it works"
        lead="You move from discovery to exit evidence in four stages. The Bank of Namibia, NAMFISA, and the Communications Regulatory Authority each keep their own decision. Buffr holds the technical layer they share."
      />

      <SplitSection
        title="Why one platform"
        kicker="Overlapping mandates should not mean three builds."
        body={
          <>
            <p>
              Payments and non-bank financial institutions overlap the Bank of
              Namibia and NAMFISA. Mobile money, unstructured supplementary
              service data, and open finance overlap the Bank of Namibia and
              the Communications Regulatory Authority under the December 2024
              memorandum of understanding. NamPost spans postal and banking
              law. Buffr ships synthetic data, reference application programming
              interfaces, the Deck, and audit once. Supervisors still assign
              tracks and approve exits on their own terms.
            </p>
          </>
        }
        visual={<ProcessPlatformSplit />}
      />

      <section className="section-block">
        <h2>The journey</h2>
        <JourneyFlow />
      </section>

      <div className="section-block">
        <h2>1. Discovery</h2>
        <p>
          You browse marketplace listings and OpenAPI surfaces. Host banks
          shortlist vendors before procurement commits production spend.
        </p>
      </div>

      <div className="section-block">
        <h2>2. Evaluation</h2>
        <p>
          Test in Sandbox provisions a workspace against Namibian synthetic
          accounts. You run consent (OAuth2 + PKCE), then call unbundled account
          information, confirmation of funds, confirmation of payee, and payment
          initiation services on synthetic accounts in your workspace.
        </p>
      </div>

      <div className="section-block">
        <h2>3. Governed testing</h2>
        <p>
          The Bank of Namibia and NAMFISA are the default pair on most
          applications. The Communications Regulatory Authority joins when
          postal, unstructured supplementary service data, information and
          communications technology, or channel rails apply. Caps, breach alerts,
          and append-only audit stay on the Observation Deck. Buffr RegLens adds
          a policy mode with human review before anything publishes.
        </p>
      </div>

      <div className="section-block">
        <h2>4. Scaling</h2>
        <p>
          Scorecards and exit certificates feed procurement and supervisory
          files. Your onward path is pilot, statutory track, wind-down, or reject.
        </p>
      </div>

      <div className="section-block">
        <h2>What Buffr does not decide</h2>
        <p>
          Notification versus Full sandbox is the regulator&apos;s call. Buffr
          records and enforces the track. We do not re-score you into a
          different path in the background.
        </p>
        <div className="link-row">
          <Link href="/eligibility">Eligibility</Link>
          <Link href="/sandbox">The Sandbox</Link>
          <Link href="/for/regulators">For regulators</Link>
          <Link className="btn btn-primary" href={`${APP_URL}/apply`}>
            Apply
          </Link>
        </div>
      </div>
    </main>
  );
}
