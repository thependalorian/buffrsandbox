import type { Metadata } from "next";
import { PageIntro } from "../../components/marketing/visuals";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description:
    "Terms governing use of the Buffr Sandbox marketing site and product console.",
};

export default function TermsPage() {
  return (
    <main className="page page-legal">
      <PageIntro
        title="Terms and conditions"
        lead="These terms cover use of this marketing site and, for admitted participants, the Buffr Sandbox product console. Sandbox participation itself is also governed by your organisation's sandbox agreement with the relevant supervisor."
      />

      <section>
        <h2>Not a licence, not an endorsement</h2>
        <p>
          Buffr Sandbox provides shared technical infrastructure: synthetic
          data, reference application programming interfaces, the
          Observation Deck, and Buffr RegLens. Admission to the sandbox,
          progress through a track, and any exit decision remain entirely
          the decision of the relevant supervisor (Bank of Namibia, NAMFISA,
          or the Communications Regulatory Authority of Namibia). Nothing on
          this site or in the console constitutes a licence, an approval, or
          an endorsement of any participant, product, or vendor.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>
          The sandbox environment uses synthetic data and mock rails. You may
          not attempt to submit real customer financial data, real payment
          card numbers, or other live personal financial data into any
          sandbox environment. You may not use the console to attack,
          scrape, or degrade the platform or another participant&apos;s
          workspace.
        </p>
      </section>

      <section>
        <h2>Accounts and access</h2>
        <p>
          Workspace access is issued per participant organisation. You are
          responsible for the security of your own credentials and for
          activity under your account. Notify us immediately if you suspect
          unauthorised access to your workspace.
        </p>
      </section>

      <section>
        <h2>Availability</h2>
        <p>
          The sandbox is provided on an as-available basis for evaluation and
          testing. We do not guarantee uptime for production traffic, and
          the sandbox must not be used to process real customer transactions.
        </p>
      </section>

      <section>
        <h2>Changes to these terms</h2>
        <p>
          We may update these terms as the platform and its regulatory
          integrations evolve. Material changes will be reflected here with
          an updated date.
        </p>
      </section>

      <p className="page-legal-updated">Last updated: 2026-09-07.</p>
    </main>
  );
}
