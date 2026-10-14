import type { Metadata } from "next";
import Link from "next/link";
import {
  ApiStackSchematic,
  PageIntro,
  SplitSection,
} from "../../components/marketing/visuals";
import { APP_URL } from "../../lib/urls";

export const metadata: Metadata = { title: "Open banking" };

export default function OpenBankingPage() {
  return (
    <main className="page">
      <PageIntro
        title="Open banking in the sandbox"
        lead="Exercise account information, payment initiation, confirmation of funds, and confirmation of payee on Namibian mock banks. Consent first, then data and payment calls on the same synthetic accounts your workspace already uses."
      />

      <SplitSection
        title="Roles you will meet"
        kicker="Namibia open banking vocabulary in plain language."
        body={
          <ul className="prose-list">
            <li>
              <strong>Payment service user.</strong> Synthetic customer in your workspace
            </li>
            <li>
              <strong>Account provider.</strong> First National Bank, Standard Bank,
              Bank Windhoek, Nedbank, and NamPost packs
            </li>
            <li>
              <strong>Account information.</strong> Accounts, balances, transactions
            </li>
            <li>
              <strong>Payment initiation.</strong> On-us, Namclear enhanced debit orders,
              and instant payments through sandbox settlement and clearing stand-ins
            </li>
            <li>
              <strong>Confirmation of funds.</strong> Funds available on a balance snapshot
            </li>
            <li>
              <strong>Confirmation of payee.</strong> Payee name match. Different risk
              from confirmation of funds.
            </li>
            <li>
              <strong>Consent.</strong> OAuth with proof key for code exchange before
              data or payment calls
            </li>
          </ul>
        }
        visual={<ApiStackSchematic />}
      />

      <div className="section-block">
        <h2>Separate services, one journey</h2>
        <p>
          Consent lives on open banking. Account information, confirmation of funds,
          confirmation of payee, and payment initiation each have their own service.
          You walk the full path a third party provider would take in production,
          without folding everything into one monolith.
        </p>
      </div>

      <div className="section-block">
        <h2>Registration is checked, not assumed</h2>
        <p>
          A third-party provider registering for consent and calling payment
          initiation is checked against a regulatory-status gate before the
          call proceeds. An unauthorised provider gets a rejection, the same
          way it would against a real supervised open-banking stack, rather
          than a silent warning field.
        </p>
      </div>

      <div className="section-block">
        <h2>National Payment System rails</h2>
        <p>
          The National Payment System console exercises Namclear, settlement,
          instant payment, and Southern African Development Community stand-ins.
          Card and electronic money rails support integration tests. Economics
          monitors Payment System Determination fee caps as evidence supervisors
          can review.
        </p>
        <p>
          NAMQR runs in the sandbox console: payload, trust check, orchestrated
          debit. You exercise Bank of Namibia NAMQR Code Standards integration
          behaviour step by step.
        </p>
      </div>

      <div className="section-block">
        <h2>Supervised from the Deck</h2>
        <p>
          Cap breaches surface on the Observation Deck while you test. The Bank
          of Namibia and Communications Regulatory Authority memorandum of
          understanding explains why shared infrastructure fits overlapping
          mandates. Buffr gives supervisors and participants one place to run
          those tests together.
        </p>
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/tpp`}>
            Third-party provider console
          </a>
          <a href={`${APP_URL}/nps`}>National Payment System console</a>
          <Link href="/for/innovators">For innovators</Link>
          <Link href="/sandbox/data">Synthetic data</Link>
        </div>
      </div>
    </main>
  );
}
