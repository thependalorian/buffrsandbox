"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useApi } from "../lib/api";
import { copy, type PersonaId } from "../lib/copy";
import {
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../components/ui";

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
    personas: ["FINTECH", "OPERATOR"],
    priority: true,
  },
  {
    href: "/lifecycle",
    label: "Lifecycle",
    desc: "Track status and exit packs",
    personas: ["FINTECH", "HOST_BANK", "REGULATOR", "OPERATOR"],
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
    personas: ["VENDOR", "HOST_BANK", "FINTECH", "OPERATOR"],
    priority: true,
  },
  {
    href: "/data",
    label: "Synthetic data",
    desc: "Catalog and transactions",
    personas: ["FINTECH", "HOST_BANK", "VENDOR", "OPERATOR"],
  },
  {
    href: "/tpp",
    label: "Third party provider portal",
    desc: "Account information, confirmation of funds, confirmation of payee, payment initiation",
    personas: ["FINTECH", "OPERATOR"],
  },
  {
    href: "/nps",
    label: "National Payment System console",
    desc: "Namclear / IPS / NISS / SADC / card / e-money",
    personas: ["OPERATOR", "HOST_BANK", "REGULATOR", "FINTECH"],
    priority: true,
  },
  {
    href: "/namqr",
    label: "NAMQR",
    desc: "Payee-presented quick response sandbox (NAMQR integration path)",
    personas: ["FINTECH", "HOST_BANK", "OPERATOR"],
  },
  {
    href: "/dlt",
    label: "Distributed ledger sandbox",
    desc: "Besu-stand-in append-only chain",
    personas: ["FINTECH", "HOST_BANK", "OPERATOR", "REGULATOR"],
  },
  {
    href: "/ml",
    label: "Machine learning sandbox",
    desc: "Structured notebook scoring pipeline",
    personas: ["FINTECH", "HOST_BANK", "OPERATOR", "REGULATOR"],
  },
  {
    href: "/tokenisation",
    label: "Tokenisation",
    desc: "Asset mint sandbox console",
    personas: ["FINTECH", "HOST_BANK", "OPERATOR", "REGULATOR"],
  },
  {
    href: "/economics",
    label: "Economics",
    desc: "Payment System Determination 10 fee-cap monitor",
    personas: ["OPERATOR", "HOST_BANK", "REGULATOR", "FINTECH"],
  },
  {
    href: "/nps-roadmap",
    label: "National Payment System 2030",
    desc: "Quarterly ritual reviews",
    personas: ["OPERATOR", "HOST_BANK", "REGULATOR"],
  },
  {
    href: "/workspaces",
    label: "Workspaces",
    desc: "Governed test environments",
    personas: ["FINTECH", "HOST_BANK", "VENDOR", "OPERATOR"],
  },
  {
    href: "/audit",
    label: "Audit trail",
    desc: "Append-only audit_events",
    personas: ["REGULATOR", "OPERATOR", "HOST_BANK"],
  },
  {
    href: "/notifications",
    label: "Notifications",
    desc: "Queue and delivery status",
    personas: ["OPERATOR", "REGULATOR", "HOST_BANK", "FINTECH"],
  },
  { href: "/hackathons", label: "Hackathons", desc: "Events and judging" },
  {
    href: "/institutions",
    label: "Institutions",
    desc: "Bank packs",
    personas: ["HOST_BANK", "OPERATOR", "FINTECH"],
  },
];

export default function HomePage() {
  const { persona, fetchApi, apiBase } = useApi();
  const [gatewayOk, setGatewayOk] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchApi("/health").then((r) => {
      if (!cancelled) setGatewayOk(r.ok);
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
        <ErrorBanner message={`${copy.gatewayDown} (${apiBase})`} />
      ) : null}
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

      <Panel
        title="Primary paths"
        description="Top actions for this persona — not every console surface at once."
      >
        <div className="home-priority">
          {priority.map((t) => (
            <Link key={t.href} href={t.href} className="home-tile">
              <strong>{t.label}</strong>
              <span>{t.desc}</span>
              {gatewayOk ? <StatusBadge status="READY" /> : null}
            </Link>
          ))}
        </div>
        {more.length > 0 ? (
          <>
            <p className="home-more-label">More</p>
            <div className="home-grid">
              {more.map((t) => (
                <Link key={t.href} href={t.href} className="home-tile">
                  <strong>{t.label}</strong>
                  <span>{t.desc}</span>
                </Link>
              ))}
            </div>
          </>
        ) : null}
      </Panel>
    </>
  );
}
