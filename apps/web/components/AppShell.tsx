"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@buffrsandbox/ui";
import { useApi } from "../lib/api";
import { copy, type PersonaId } from "../lib/copy";

type NavLink = {
  href: string;
  label: string;
  personas?: PersonaId[];
};

type NavGroup = {
  id: string;
  label: string;
  links: NavLink[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    id: "revenue",
    label: "Revenue and trade",
    links: [
      { href: "/tax", label: copy.nav.tax, personas: ["OPERATOR", "REGULATOR", "INNOVATOR"] },
      { href: "/customs", label: copy.nav.customs, personas: ["OPERATOR", "REGULATOR", "INNOVATOR"] },
      { href: "/e-invoicing", label: copy.nav.eInvoicing, personas: ["OPERATOR", "REGULATOR", "INNOVATOR"] },
    ],
  },
  {
    id: "custody",
    label: "Custody and law",
    links: [
      { href: "/framework-register", label: copy.nav.frameworkRegister, personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR"] },
      { href: "/legal-basis", label: copy.nav.legalBasis, personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR", "VENDOR"] },
    ],
  },
  {
    id: "operate",
    label: "Operate",
    links: [
      { href: "/", label: copy.nav.home },
      { href: "/apply", label: copy.nav.apply, personas: ["INNOVATOR", "OPERATOR"] },
      {
        href: "/lifecycle",
        label: copy.nav.lifecycle,
        personas: ["INNOVATOR", "HOST", "REGULATOR", "OPERATOR"],
      },
      {
        href: "/tpp",
        label: copy.nav.tpp,
        personas: ["INNOVATOR", "OPERATOR"],
      },
      {
        href: "/registry",
        label: copy.nav.registry,
        personas: ["INNOVATOR", "REGULATOR", "OPERATOR"],
      },
      {
        href: "/open-banking",
        label: copy.nav.openBanking,
        personas: ["INNOVATOR", "OPERATOR"],
      },
      {
        href: "/workspaces",
        label: copy.nav.workspaces,
        personas: ["INNOVATOR", "HOST", "VENDOR", "OPERATOR"],
      },
      {
        href: "/credentials",
        label: copy.nav.credentials,
        personas: ["INNOVATOR", "HOST", "VENDOR", "OPERATOR"],
      },
    ],
  },
  {
    id: "data",
    label: "Data",
    links: [
      {
        href: "/data",
        label: copy.nav.data,
        personas: ["INNOVATOR", "HOST", "VENDOR", "OPERATOR"],
      },
      {
        href: "/marketplace",
        label: copy.nav.marketplace,
        personas: ["VENDOR", "HOST", "INNOVATOR", "OPERATOR"],
      },
      {
        href: "/institutions",
        label: copy.nav.institutions,
        personas: ["HOST", "OPERATOR", "INNOVATOR"],
      },
    ],
  },
  {
    id: "supervise",
    label: "Supervise",
    links: [
      {
        href: "/observation",
        label: copy.nav.observation,
        personas: ["REGULATOR", "OPERATOR"],
      },
      {
        href: "/audit",
        label: copy.nav.audit,
        personas: ["REGULATOR", "OPERATOR", "HOST"],
      },
      {
        href: "/notifications",
        label: copy.nav.notifications,
        personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR"],
      },
      {
        href: "/access-requests",
        label: "Access requests",
        personas: ["REGULATOR", "HOST", "INNOVATOR", "VENDOR"],
      },
      {
        // T137/X160 + J173 — the platform's highest-privilege actions
        // (emergency-stop, case-officer reassignment, org export) had no
        // dedicated console surface at all before this; PLATFORM_ADMIN-only.
        href: "/platform-admin",
        label: copy.nav.platformAdmin,
        personas: ["OPERATOR"],
      },
    ],
  },
  {
    // Refero uplift (2026-09-16): "Rails & extensions" + "Trust & identity"
    // consolidated into one "Programme" group -- the uplift's locked 4-group
    // structure is Operate / Data / Supervise / Programme, not 5. Both were
    // already the same kind of thing (regulatory-programme-scoped verticals
    // a participant opts into), just split across two labels with no real
    // distinction a user could act on.
    id: "programme",
    label: "Programme",
    links: [
      {
        href: "/nps",
        label: "National Payment System",
        personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"],
      },
      {
        href: "/liquidity",
        label: "Liquidity and gridlock",
        personas: ["OPERATOR", "HOST", "REGULATOR"],
      },
      {
        href: "/namqr",
        label: copy.nav.namqr,
        personas: ["INNOVATOR", "HOST", "OPERATOR"],
      },
      {
        href: "/dlt",
        label: copy.nav.dlt,
        personas: ["INNOVATOR", "HOST", "OPERATOR", "REGULATOR"],
      },
      {
        href: "/ml",
        label: copy.nav.ml,
        personas: ["INNOVATOR", "HOST", "OPERATOR", "REGULATOR"],
      },
      {
        href: "/tokenisation",
        label: copy.nav.tokenisation,
        personas: ["INNOVATOR", "HOST", "OPERATOR", "REGULATOR"],
      },
      {
        href: "/economics",
        label: copy.nav.economics,
        personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"],
      },
      {
        href: "/nps-roadmap",
        label: copy.nav.npsRoadmap,
        personas: ["OPERATOR", "HOST", "REGULATOR"],
      },
      {
        href: "/risk",
        label: copy.nav.risk,
        personas: ["OPERATOR", "REGULATOR", "HOST"],
      },
      {
        href: "/dispute",
        label: copy.nav.dispute,
        personas: ["OPERATOR", "REGULATOR", "HOST"],
      },
      {
        href: "/ledger",
        label: copy.nav.ledger,
        personas: ["OPERATOR", "HOST", "REGULATOR"],
      },
      {
        href: "/policy",
        label: copy.nav.policy,
        personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR"],
      },
      {
        href: "/atm",
        label: copy.nav.atm,
        personas: ["OPERATOR", "HOST", "REGULATOR"],
      },
      {
        href: "/infrastructure",
        label: copy.nav.infrastructure,
        personas: ["OPERATOR", "REGULATOR"],
      },
      {
        href: "/digital-id",
        label: copy.nav.digitalId,
        personas: ["OPERATOR", "INNOVATOR", "HOST", "REGULATOR"],
      },
      {
        href: "/consents",
        label: copy.nav.consents,
        personas: ["OPERATOR", "INNOVATOR", "HOST"],
      },
      {
        href: "/regulatory-status",
        label: copy.nav.regulatoryStatus,
        personas: ["OPERATOR", "REGULATOR", "INNOVATOR"],
      },
      {
        href: "/digital-trust",
        label: copy.nav.digitalTrust,
        personas: ["OPERATOR", "REGULATOR", "HOST"],
      },
      {
        href: "/dpi-journey",
        label: copy.nav.dpiJourney,
        personas: ["OPERATOR", "INNOVATOR", "REGULATOR"],
      },
    ],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { persona, setPersona, sessionExpired, resetDemoSession } = useApi();

  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    links: g.links.filter((l) => !l.personas || l.personas.includes(persona)),
  })).filter((g) => g.links.length > 0);

  const currentGroup = NAV_GROUPS.find((g) =>
    g.links.some((l) => isActive(pathname, l.href)),
  );
  // Real breadcrumb (docs/DESIGN_SYSTEM.md Section 3.1's long-flagged gap):
  // the section eyebrow already answers "which group" -- this answers "which
  // page, and how do I get back," derived from the same NAV_GROUPS config so
  // it can never drift out of sync with the sidebar (one source of truth,
  // per Section 3.4 IA rule 4).
  const currentLink = currentGroup?.links.find((l) => isActive(pathname, l.href));

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <Link href="/" className="sidebar-brand">
          <BrandLogo height={40} />
        </Link>
        <label className="persona-label" htmlFor="persona">
          Demo persona
        </label>
        <select
          id="persona"
          className="persona-select"
          value={persona}
          onChange={(e) => setPersona(e.target.value as PersonaId)}
        >
          {(Object.keys(copy.personas) as PersonaId[]).map((id) => (
            <option key={id} value={id}>
              {copy.personas[id]}
            </option>
          ))}
        </select>
        <nav className="sidebar-nav" aria-label="App">
          {groups.map((group) => (
            <div key={group.id} className="nav-group">
              <p className="nav-group-label">{group.label}</p>
              {group.links.map((link) => {
                const active = isActive(pathname, link.href);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={active ? "nav-link active" : "nav-link"}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <p className="sidebar-note">
          Auth is demo headers until identity-service IdP ships.
        </p>
      </aside>
      <main className="app-main">
        {sessionExpired ? (
          <div className="error-banner" role="alert" style={{ marginBottom: "1rem" }}>
            Your demo session isn't authorized for the last request.{" "}
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginLeft: "0.5rem" }}
              onClick={resetDemoSession}
            >
              Reset demo session
            </button>
          </div>
        ) : null}
        <div className="app-main-inner">
          {currentGroup ? (
            <span className="section-eyebrow">{currentGroup.label.toUpperCase()}</span>
          ) : null}
          {currentGroup && currentLink && currentLink.href !== "/" ? (
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link href="/">{copy.nav.home}</Link>
              <span className="breadcrumb-sep" aria-hidden="true">
                /
              </span>
              <span className="breadcrumb-current">{currentLink.label}</span>
            </nav>
          ) : null}
          {children}
        </div>
      </main>
    </div>
  );
}
