import type { Metadata } from "next";
import Link from "next/link";
import { ApiStackSchematic, PageIntro, SplitSection } from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "For innovators" };

export default function ForInnovatorsPage() {
  return (
    <main className="page">
      <PageIntro
        title="For innovators, including fintechs and third party providers"
        lead="Integrate once against reference account information and confirmation of funds on Namibian mock account servicers. Supervisors see your behaviour under caps they set."
      />

      <SplitSection
        title="Your first week"
        body={
          <ul className="prose-list">
            <li>Apply and receive a workspace</li>
            <li>Run consent with OAuth2 + PKCE</li>
            <li>Call account information, confirmation of funds, confirmation of payee, and payment initiation on synthetic accounts</li>
            <li>
              Unstructured supplementary service data and mobile-channel products
              may involve Bank of Namibia and Communications Regulatory
              Authority memorandum coordination. Neither supervisor hosts this
              stack today.
            </li>
          </ul>
        }
        visual={<ApiStackSchematic />}
      />

      <div className="section-block">
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/apply`}>
            Apply to sandbox
          </a>
          <Link href="/open-banking">Open banking</Link>
          <Link href="/eligibility">Eligibility</Link>
        </div>
      </div>
    </main>
  );
}
