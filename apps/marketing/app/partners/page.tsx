import type { Metadata } from "next";
import Link from "next/link";
import {
  PageIntro,
  SupervisorPlatformMap,
} from "../../components/marketing/visuals";

export const metadata: Metadata = { title: "Partners" };

export default function PartnersPage() {
  return (
    <main className="page">
      <PageIntro
        title="Partners"
        lead="Buffr runs the platform. Banks host proof-of-concept tests. The Bank of Namibia, NAMFISA, and the Communications Regulatory Authority keep independent decisions on shared infrastructure."
      />

      <section className="section-block split-section">
        <div className="split-section-copy">
          <h2>Host banks</h2>
          <ul className="prose-list">
            <li>First National Bank Namibia</li>
            <li>Standard Bank Namibia</li>
            <li>Bank Windhoek</li>
            <li>Nedbank Namibia</li>
            <li>NamPost, postal bank with banking and National Payment System licence</li>
          </ul>
          <div className="link-row">
            <Link href="/for/banks">For banks</Link>
          </div>
        </div>
        <SupervisorPlatformMap />
      </section>

      <div className="section-block">
        <h2>Supervisors</h2>
        <ul className="prose-list">
          <li>
            <strong>Bank of Namibia.</strong> Payments and FinTech Innovations
            process.{" "}
            <Link href="/for/regulators">Full thesis</Link>
          </li>
          <li>
            <strong>NAMFISA.</strong> Non-bank financial institution seven-stage guidance-note sandbox.{" "}
            <Link href="/for/regulators">Full thesis</Link>
          </li>
          <li>
            <strong>Communications Regulatory Authority.</strong> Communications Act mandate, including Universal Service Fund tower rollout and subsidy oversight. Information and communications technology sandbox planned. First-class Buffr tenant today.{" "}
            <Link href="/for/regulators">Full thesis</Link>
          </li>
        </ul>
      </div>

      <div className="section-block">
        <div className="link-row">
          <Link href="/for/innovators">For innovators</Link>
          <Link href="/for/vendors">For vendors</Link>
          <Link href="/resources">Resources</Link>
        </div>
      </div>
    </main>
  );
}
