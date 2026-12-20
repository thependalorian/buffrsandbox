"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApi } from "../../lib/api";
import { copy, type PersonaId } from "../../lib/copy";
import {
  Callout,
  ErrorBanner,
  KpiGrid,
  LiveStatus,
  PageHeader,
  Panel,
} from "../../components/ui";
import { StatusStrip } from "../../components/layouts/StatusStrip";
import { FirstRun } from "../../components/FirstRun";

type Tile = {
  href: string;
  label: string;
  desc: string;
  personas?: PersonaId[];
  priority?: boolean;
};

const TILES: Tile[] = [
  {
    href: "/apply",
    label: "Apply",
    desc: "Start a sandbox application",
    personas: ["INNOVATOR", "OPERATOR"],
    priority: true,
  },
  {
    href: "/innovator-profile",
    label: "Innovator profile",
    desc: "Legal form and contacts before submit",
    personas: ["INNOVATOR", "OPERATOR"],
    priority: true,
  },
  {
    href: "/lifecycle",
    label: "Lifecycle",
    desc: "Track status and exit packs",
    personas: ["INNOVATOR", "HOST", "REGULATOR", "OPERATOR"],
    priority: true,
  },
  {
    href: "/observation",
    label: "Observation Deck",
    desc: "Regulator KPIs and Buffr RegLens shell",
    personas: ["REGULATOR", "OPERATOR"],
    priority: true,
  },
  {
    href: "/marketplace",
    label: "Marketplace",
    desc: "Test in Sandbox",
    personas: ["VENDOR", "HOST", "INNOVATOR", "OPERATOR"],
    priority: true,
  },
  {
    href: "/data",
    label: "Synthetic data",
    desc: "Catalog and transactions",
    personas: ["INNOVATOR", "HOST", "VENDOR", "OPERATOR"],
  },
  {
    href: "/tpp",
    label: "Third party provider portal",
    desc: "Account information, confirmation of funds, confirmation of payee, payment initiation",
    personas: ["INNOVATOR", "OPERATOR"],
  },
  {
    href: "/nps",
    label: "National Payment System console",
    desc: "Namclear / IPS / NISS / SADC / card / e-money",
    personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"],
    priority: true,
  },
  {
    href: "/namqr",
    label: "NAMQR",
    desc: "Payee-presented quick response sandbox (NAMQR integration path)",
    personas: ["INNOVATOR", "HOST", "OPERATOR"],
  },
  {
    href: "/dlt",
    label: "Distributed ledger sandbox",
    desc: "Besu-stand-in append-only chain",
    personas: ["INNOVATOR", "HOST", "OPERATOR", "REGULATOR"],
  },
  {
    href: "/ml",
    label: "Machine learning sandbox",
    desc: "Structured notebook scoring pipeline",
    personas: ["INNOVATOR", "HOST", "OPERATOR", "REGULATOR"],
  },
  {
    href: "/tokenisation",
    label: "Tokenisation",
    desc: "Asset mint sandbox console",
    personas: ["INNOVATOR", "HOST", "OPERATOR", "REGULATOR"],
  },
  {
    href: "/economics",
    label: "Economics",
    desc: "Payment System Determination 10 fee-cap monitor",
    personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"],
  },
  {
    href: "/nps-roadmap",
    label: "National Payment System 2030",
    desc: "Quarterly ritual reviews",
    personas: ["OPERATOR", "HOST", "REGULATOR"],
  },
  {
    href: "/workspaces",
    label: "Workspaces",
    desc: "Governed test environments",
    personas: ["INNOVATOR", "HOST", "VENDOR", "OPERATOR"],
  },
  {
    href: "/audit",
    label: "Audit trail",
    desc: "Append-only audit_events",
    personas: ["REGULATOR", "OPERATOR", "HOST"],
  },
  {
    href: "/notifications",
    label: "Notifications",
    desc: "Queue and delivery status",
    personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR"],
  },
  {
    href: "/institutions",
    label: "Institutions",
    desc: "Bank packs",
    personas: ["HOST", "OPERATOR", "INNOVATOR"],
  },
  {
    href: "/risk",
    label: "Risk cases",
    desc: "Fraud and AML case queue",
    personas: ["OPERATOR", "REGULATOR", "HOST"],
  },
  {
    href: "/dispute",
    label: "Disputes",
    desc: "Refund, chargeback, and service-issue cases",
    personas: ["OPERATOR", "REGULATOR", "HOST"],
  },
  {
    href: "/ledger",
    label: "Product ledger",
    desc: "Double-entry ledger and reconciliation",
    personas: ["OPERATOR", "HOST", "REGULATOR"],
  },
  {
    href: "/policy",
    label: "Policy as code",
    desc: "Policy definitions and test evaluations",
    personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR"],
  },
  {
    href: "/atm",
    label: "ATM network",
    desc: "Simulated ATM / VTM / blockchain-ATM network",
    personas: ["OPERATOR", "HOST", "REGULATOR"],
  },
  {
    href: "/infrastructure",
    label: "USF infrastructure",
    desc: "CRAN Universal Service Fund reference data",
    personas: ["OPERATOR", "REGULATOR"],
  },
  {
    href: "/digital-id",
    label: "Digital ID",
    desc: "Synthetic e-KYC verification requests",
    personas: ["OPERATOR", "INNOVATOR", "HOST", "REGULATOR"],
  },
  {
    href: "/consents",
    label: "Consents",
    desc: "General-purpose credential-sharing consent",
    personas: ["OPERATOR", "INNOVATOR", "HOST"],
  },
  {
    href: "/regulatory-status",
    label: "Regulatory status",
    desc: "Simulated TPP regulatory-status checks",
    personas: ["OPERATOR", "REGULATOR", "INNOVATOR"],
  },
  {
    href: "/digital-trust",
    label: "Digital trust (PKI)",
    desc: "DigiNam accreditations, certificates, e-signatures",
    personas: ["OPERATOR", "REGULATOR", "HOST"],
  },
];

export default function HomePage() {
  const { persona, fetchApi } = useApi();
  const [gatewayOk, setGatewayOk] = useState<boolean | null>(null);
  // Custom layout (docs/DESIGN_SYSTEM.md Section 5, "dark priority tiles" —
  // Section 1.5 keeps this as this page's own grandfathered choice, not a
  // pattern to repeat elsewhere): reuses the
  // same real /observation/deck/nps fan-out the nps console page already
  // calls for its own "Service health" panel — not a new backend surface,
  // just a second, more prominent read of data that already exists. Scoped
  // honestly to the NPS FMI rails it actually covers, not labeled as "every
  // platform service" when it isn't.
  const [npsServices, setNpsServices] = useState<Record<string, { status?: string }>>({});

  useEffect(() => {
    let cancelled = false;
    fetchApi("/health").then((r) => {
      if (!cancelled) setGatewayOk(r.ok);
    });
    fetchApi("/observation/deck/nps").then((r) => {
      if (cancelled || !r.ok) return;
      const data = r.data as { services?: Record<string, { status?: string }> } | null;
      setNpsServices(data?.services || {});
    });
    return () => {
      cancelled = true;
    };
  }, [fetchApi]);

  const visible = useMemo(
    () =>
      TILES.filter((t) => !t.personas || t.personas.includes(persona)),
    [persona],
  );
  const priority = visible.filter((t) => t.priority).slice(0, 3);
  const more = visible.filter((t) => !priority.includes(t));

  return (
    <>
      <PageHeader
        title={copy.personas[persona]}
        description={copy.appTagline}
      />
      {gatewayOk === false ? (
        <ErrorBanner message={copy.gatewayDown} />
      ) : null}
      {persona === "INNOVATOR" ? <FirstRun /> : null}
      <KpiGrid
        items={[
          {
            label: "Gateway",
            value: gatewayOk === null ? "…" : gatewayOk ? "up" : "down",
            hint: "API health",
            trend: {
              direction:
                gatewayOk === true
                  ? "up"
                  : gatewayOk === false
                    ? "down"
                    : "flat",
              label:
                gatewayOk === null
                  ? "Checking"
                  : gatewayOk
                    ? "Reachable"
                    : "Unreachable",
            },
          },
          {
            label: "Persona",
            value: persona,
            hint: "Demo header role",
          },
          {
            label: "Auth mode",
            value: "demo headers",
            hint: "Until identity-service IdP",
          },
        ]}
      />

      <LiveStatus message={gatewayOk === null ? copy.consoleStates.home.gatewayChecking : gatewayOk ? copy.consoleStates.home.gatewayUp : copy.consoleStates.home.gatewayDown} />
      <Callout title={copy.consoleStates.home.railHealthTitle} tone="info">
        {copy.consoleStates.home.railHealthBody}
      </Callout>
      <StatusStrip
        items={[
          { label: "Gateway", ok: gatewayOk },
          ...["namclear", "niss", "ips", "sadc", "card", "emoney"].map((key) => ({
            label: key,
            ok: npsServices[key] ? npsServices[key].status === "ok" : null,
          })),
        ]}
      />

      <Panel
        title="Primary paths"
        description="Top actions for this persona, not every console surface at once."
      >
        <div className="home-priority">
          {priority.map((t, i) => (
            <Link key={t.href} href={t.href} className="home-tile">
              <span className="home-tile-index">{String(i + 1).padStart(2, "0")}</span>
              <strong>{t.label}</strong>
              <span>{t.desc}</span>
            </Link>
          ))}
        </div>
        {more.length > 0 ? (
          <details className="home-more">
            <summary className="home-more-label">
              More ({more.length} additional surfaces)
            </summary>
            <div className="home-grid">
              {more.map((t) => (
                <Link key={t.href} href={t.href} className="home-tile">
                  <strong>{t.label}</strong>
                  <span>{t.desc}</span>
                </Link>
              ))}
            </div>
          </details>
        ) : null}
      </Panel>
    </>
  );
}
