import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, TrustPills } from "../../components/marketing/visuals";
import { APP_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "Eligibility" };

export default function EligibilityPage() {
  return (
    <main className="page">
      <PageIntro
        title="Eligibility"
        lead="Buffr records whichever track your regulator assigns. We do not silently move you into a different path with an internal score."
      />

      <div className="section-block">
        <h2>Who applies</h2>
        <ul className="prose-list">
          <li>Innovators, including fintechs and third party providers building on synthetic rails</li>
          <li>Host banks running innovation or procurement proof-of-concept tests</li>
          <li>
            Supervisors at the Bank of Namibia, NAMFISA, and the Communications
            Regulatory Authority when postal, unstructured supplementary service
            data, or information and communications technology rails apply
          </li>
          <li>Vendors listing on the marketplace</li>
        </ul>
      </div>

      <div className="section-block">
        <h2>Tracks</h2>
        <p>
          <strong>Notification.</strong> Lighter caps when your regulator picks
          this path. Consumer and duration limits sit in the Testing Agreement.
        </p>
        <p>
          <strong>Full sandbox.</strong> Formal Testing Agreement, SLA clocks,
          progress reporting, and an exit evidence pack. The track is set at
          creation or by regulator action.
        </p>
        <p>
          Eligibility snapshots advise the regulator. They are not an automatic
          admission gate.
        </p>
      </div>

      <div className="section-block">
        <h2>External criteria (we do not invent these)</h2>
        <ul className="prose-list">
          <li>NAMFISA, seven-stage guidance-note sandbox for non-bank financial institution cohorts</li>
          <li>Bank of Namibia, FinTech Innovations Framework and admitted-firms posture</li>
          <li>
            Communications Regulatory Authority, Communications Act mandate and
            planned information and communications technology sandbox policy
          </li>
        </ul>
        <TrustPills
          items={[
            "Regulator assigns track",
            "Buffr enforces caps",
            "No auto-licence",
          ]}
        />
      </div>

      <div className="section-block">
        <Link className="btn btn-primary" href={`${APP_URL}/apply`}>
          Start an application
        </Link>
      </div>
    </main>
  );
}
