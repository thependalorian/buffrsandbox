import type { Metadata } from "next";
import Link from "next/link";
import {
  Breadcrumb,
  PageIntro,
  SplitSection,
  WorkspaceSchematic,
} from "../../../components/marketing/visuals";
import { APP_URL } from "../../../lib/urls";

export const metadata: Metadata = { title: "Digital Sandbox" };

export default function DigitalSandboxPage() {
  return (
    <main className="page">
      <Breadcrumb trail={[{ href: "/sandbox", label: "Sandbox" }, { label: "Digital Sandbox" }]} />
      <PageIntro
        title="Digital Sandbox"
        lead="You provision an isolated workspace, invite an innovator, and test against synthetic Namibian rails. Production cores stay untouched."
      />

      <SplitSection
        title="Inside a workspace"
        body={
          <ul className="prose-list">
            <li>Provision, ready, suspend, destroy lifecycle</li>
            <li>Reference account information, confirmation of funds, confirmation of payee, and payment initiation on mock account servicers</li>
            <li>Caps and activity visible on the Observation Deck</li>
            <li>Exit packs with evidence for supervisor review.</li>
          </ul>
        }
        visual={<WorkspaceSchematic />}
      />

      <div className="section-block">
        <div className="link-row">
          <a className="btn btn-primary" href={`${APP_URL}/workspaces`}>
            Open workspaces
          </a>
          <Link href="/sandbox">Sandbox hub</Link>
          <Link href="/how-it-works">How it works</Link>
        </div>
      </div>
    </main>
  );
}
