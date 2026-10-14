import type { Metadata } from "next";
import Link from "next/link";
import {
  PageIntro,
  SplitSection,
  WorkspaceSchematic,
} from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "For banks" };

export default function ForBanksPage() {
  return (
    <main className="page">
      <PageIntro
        title="For host banks"
        lead="You run vendor proof-of-concept tests and innovation trials without opening core banking or production customer data."
      />

      <div className="section-block">
        <p>
          Today a vendor pilot means procurement sign-off before there is any
          proof it works, engineering time spent standing up a temporary
          environment by hand, production data constraints that slow every
          step down, and a vendor failure that only surfaces once budget and
          time are already spent.
        </p>
      </div>

      <SplitSection
        title="What changes for your team"
        body={
          <ul className="prose-list">
            <li>Faster proof-of-concept tests with evidence risk and security teams accept</li>
            <li>Synthetic Namibian packs for FNB, Standard, Windhoek, Nedbank, NamPost</li>
            <li>
              NamPost tests may bring Communications Regulatory Authority postal
              oversight alongside banking supervisors. Same Deck, one product.
            </li>
          </ul>
        }
        visual={<WorkspaceSchematic />}
      />

      <div className="section-block">
        <div className="link-row">
          <a className="btn btn-primary" href={APP_URL}>
            Open bank console
          </a>
          <Link href="/sandbox/marketplace">Marketplace</Link>
          <Link href="/partners">Partners</Link>
        </div>
      </div>
    </main>
  );
}
