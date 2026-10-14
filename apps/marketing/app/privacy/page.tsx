import type { Metadata } from "next";
import { PageIntro } from "../../components/marketing/visuals";

export const metadata: Metadata = {
  title: "Privacy policy",
  description:
    "How Buffr Sandbox collects, stores, and protects data across the sandbox, Observation Deck, and Buffr RegLens.",
};

export default function PrivacyPage() {
  return (
    <main className="page page-legal">
      <PageIntro
        title="Privacy policy"
        lead="Buffr Sandbox is shared sandbox infrastructure for banks, innovators, and regulators. This page explains what we collect on this marketing site and inside the product console, and how it is handled."
      />

      <section>
        <h2>What we collect</h2>
        <p>
          On this marketing site we collect standard web analytics (pages
          viewed, referrer, device type) and any information you submit
          voluntarily through the console&apos;s application flow (organisation
          name, contact details, track selection). We do not collect payment
          card data on this site.
        </p>
      </section>

      <section>
        <h2>Sandbox and console data</h2>
        <p>
          Inside the product console, participant organisations submit
          workspace, application, and synthetic transaction data governed by
          each participant&apos;s sandbox agreement. That data is used to run
          the sandbox, populate the Observation Deck for the relevant
          supervisor, and produce exit evidence. It is not sold or shared
          with third parties outside the applicable supervisory process.
        </p>
      </section>

      <section>
        <h2>Supervisor visibility</h2>
        <p>
          The Bank of Namibia, NAMFISA, and the Communications Regulatory
          Authority of Namibia see the workspace and audit data relevant to
          their own mandate through the Observation Deck. Supervisors keep
          independent decisions; Buffr does not alter or filter what a
          supervisor can see for its own participants.
        </p>
      </section>

      <section>
        <h2>Retention and deletion</h2>
        <p>
          Application and workspace records are retained for the duration of
          a participant&apos;s sandbox engagement and for the period required
          by applicable regulatory record-keeping obligations. Account
          deletion requests can be made through your workspace administrator
          or by contacting us using the details below; we will confirm what
          is deleted and what must be retained for regulatory purposes.
        </p>
      </section>

      <section>
        <h2>Cookies</h2>
        <p>
          This site uses a small number of cookies for essential site
          function and aggregate analytics. You can accept or decline
          non-essential cookies from the banner shown on your first visit,
          and change your choice at any time by clearing your browser&apos;s
          site data for sandbox.buffr.ai.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Questions about this policy or a data request: reach us through
          your workspace administrator, or via the contact details on the{" "}
          <a href="/resources">resources</a> page.
        </p>
      </section>

      <p className="page-legal-updated">Last updated: 2026-09-07.</p>
    </main>
  );
}
