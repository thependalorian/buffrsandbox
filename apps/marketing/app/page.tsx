import Link from "next/link";
import { BrandLogo } from "@buffrsandbox/ui";
import {
  JourneyFlow,
  ProcessPlatformSplit,
  SupervisorPlatformMap,
  TrustPills,
} from "../components/marketing/visuals";
import { APP_URL } from "../lib/urls";

export default function MarketingHome() {
  return (
    <>
      <main>
      <div className="hero-plane">
        <div className="hero-content">
          <div className="hero-brand">
            <BrandLogo height={72} priority />
          </div>
          <h1 className="hero-headline">
            Test financial innovation without production risk.
          </h1>
          <p className="hero-support">
            You invite innovators into isolated workspaces on Namibian synthetic
            data. Supervisors watch from the Deck. The Bank of Namibia, NAMFISA,
            and the Communications Regulatory Authority of Namibia run process
            today. Buffr runs the shared technical layer where their mandates
            overlap.
          </p>
          <div className="hero-cta">
            <Link className="btn btn-primary" href={`${APP_URL}/apply`}>
              Open the sandbox
            </Link>
            <Link className="btn btn-ghost" href="/how-it-works">
              See the journey
            </Link>
          </div>
        </div>
        <img
          className="hero-visual"
          src="/screenshots/console-home.jpg"
          alt="The Buffr Sandbox console: a persona home screen showing gateway health and primary paths into Apply, Lifecycle, and Marketplace"
          width={1483}
          height={829}
        />
      </div>

      <div className="home-below">
        <section className="home-section">
          <h2>Paper process is not a test environment</h2>
          <p>
            Namibia&apos;s supervisors guide cohorts through guidance notes,
            frameworks, and planned information and communications technology
            policy. None of them operate synthetic data platforms, mock bank
            application programming interfaces, or governed workspaces. Banks and
            innovators still need a place to prove behaviour before production.
          </p>
          <div className="page-hero-schematic">
            <ProcessPlatformSplit />
          </div>
        </section>

        <section className="home-section-alt">
          <div className="home-section-alt-inner">
            <h2>What you get on Buffr</h2>
            <p>
              One stack for discovery, evaluation, supervised testing, and exit
              evidence. Buffr RegLens sits on the Deck when policy work needs
              citations and human review.
            </p>
            <ul className="path-grid">
              <li>
                <Link href="/sandbox/digital">
                  <strong>Workspaces</strong>
                  <span>Isolated Test-in-Sandbox environments scoped by organisation.</span>
                </Link>
              </li>
              <li>
                <Link href="/sandbox/data">
                  <strong>Synthetic data</strong>
                  <span>Five Namibian institution packs with realistic product shapes.</span>
                </Link>
              </li>
              <li>
                <Link href="/sandbox/marketplace">
                  <strong>Marketplace</strong>
                  <span>Find vendors. Invite tests. Keep scorecards.</span>
                </Link>
              </li>
              <li>
                <Link href="/sandbox/observation">
                  <strong>Observation Deck</strong>
                  <span>Caps, breaches, three supervisors.</span>
                </Link>
              </li>
              <li>
                <Link href="/reglens">
                  <strong>Buffr RegLens</strong>
                  <span>Citation-backed policy research on the Deck.</span>
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <section className="home-section">
          <h2>Your path through the sandbox</h2>
          <p>
            Four moves. Same rails whether you are a bank, an innovator, or a
            vendor listing an application programming interface.
          </p>
          <JourneyFlow />
          <div className="link-row">
            <Link href="/how-it-works">Full journey</Link>
            <Link href="/eligibility">Tracks and eligibility</Link>
          </div>
        </section>

        <section className="home-section-alt">
          <div className="home-section-alt-inner">
            <h2>Built for your role</h2>
            <ul className="path-grid">
              <li>
                <Link href="/for/banks">
                  <strong>Host banks</strong>
                  <span>Run vendor proof-of-concept tests without opening core banking.</span>
                </Link>
              </li>
              <li>
                <Link href="/for/innovators">
                  <strong>Innovators, including fintechs and third party providers</strong>
                  <span>Prove account information and confirmation of funds on Namibian mock account servicers.</span>
                </Link>
              </li>
              <li>
                <Link href="/for/regulators">
                  <strong>Bank of Namibia, NAMFISA, Communications Regulatory Authority</strong>
                  <span>Shared Deck. Separate decisions.</span>
                </Link>
              </li>
              <li>
                <Link href="/for/vendors">
                  <strong>Vendors</strong>
                  <span>List APIs. Earn Test-in-Sandbox invites.</span>
                </Link>
              </li>
            </ul>
          </div>
        </section>

        <section className="home-section">
          <h2>Three supervisors, one platform</h2>
          <p>
            Mobile money and unstructured supplementary service data channels
            touch the Bank of Namibia and the Communications Regulatory
            Authority. Non-bank financial institution products touch NAMFISA.
            NamPost sits across postal and banking. Building three
            digital sandboxes would waste money and split participants.
          </p>
          <SupervisorPlatformMap />
          <div className="link-row" style={{ marginTop: "1.5rem" }}>
            <Link href="/for/regulators">For regulators</Link>
            <Link href="/partners">Partners</Link>
          </div>
        </section>

        <section className="home-section-alt">
          <div className="home-section-alt-inner">
            <h2>How we work with supervisors</h2>
            <p>
              Buffr records whichever track your regulator assigns. Supervisors
              keep independent decisions. Exit evidence supports onward licensing
              or procurement. Buffr does not issue licences.
            </p>
            <TrustPills
              items={[
                "Regulator assigns track",
                "Synthetic data by design",
                "Transparent audit trail",
                "Ship now, share infrastructure",
              ]}
            />
            <div className="hero-cta">
              <Link className="btn btn-primary" href={`${APP_URL}/apply`}>
                Apply
              </Link>
              <Link className="btn btn-ghost" href="/for/regulators">
                Request a Deck demo
              </Link>
            </div>
          </div>
        </section>
      </div>
      </main>
    </>
  );
}
