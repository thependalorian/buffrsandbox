"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { BrandLogo } from "@buffrsandbox/ui";
import { isActiveRoute } from "../lib/nav-active";
import { useApi } from "../lib/api";
import { capabilitiesForPersona, visibleNavigation } from "../lib/capabilities";
import { copy, type PersonaId } from "../lib/copy";
import { LiveStatus } from "./ui";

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
    id: "operate",
    label: "Operate",
    links: [
      { href: "/", label: copy.nav.home },
      { href: "/apply", label: copy.nav.apply, personas: ["INNOVATOR", "OPERATOR"] },
      {
        href: "/innovator-profile",
        label: copy.nav.innovatorProfile,
        personas: ["INNOVATOR", "OPERATOR"],
      },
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
        href: "/health",
        label: copy.nav.health,
        personas: ["OPERATOR", "INNOVATOR", "HOST", "REGULATOR"],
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
    id: "commerce-logistics",
    label: "Commerce and logistics",
    links: [
      { href: "/postal", label: copy.nav.postalNetwork, personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"] },
      { href: "/commerce", label: copy.nav.commerce, personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"] },
      { href: "/logistics", label: copy.nav.logistics, personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"] },
      { href: "/licensing", label: copy.nav.licensing, personas: ["OPERATOR", "HOST", "REGULATOR", "INNOVATOR"] },
    ],
  },
  {
    id: "custody",
    label: "Custody and law",
    links: [
      { href: "/framework-register", label: copy.nav.frameworkRegister, personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR"] },
      { href: "/legal-basis", label: copy.nav.legalBasis, personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR", "VENDOR"] },
      { href: "/capabilities", label: copy.nav.capabilities, personas: ["OPERATOR", "REGULATOR", "HOST", "INNOVATOR", "VENDOR"] },
    ],
  },
];

const isActive = isActiveRoute;

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { persona, setPersona, sessionExpired, resetDemoSession, mode, signOut, memberships, orgId, setActiveOrgId, role } = useApi();

  const [navOpen, setNavOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const menuButton = useRef<HTMLButtonElement>(null);
  // The drawer closes on navigation and on Escape, and focus returns to the menu button.
  useEffect(() => setNavOpen(false), [pathname]);
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setNavOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [navOpen]);

  const needle = navQuery.trim().toLowerCase();
  const capabilities = capabilitiesForPersona(persona);
  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    links: visibleNavigation(
      g.links.filter((l) => (!l.personas || l.personas.includes(persona)) && (!needle || l.label.toLowerCase().includes(needle))),
      capabilities,
    ),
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
      <a className="skip-link" href="#main-content">
        {copy.primitives.skipToContent}
      </a>
      <LiveStatus message={`${copy.primitives.shell.personaLabel}: ${copy.personas[persona]}`} />
      <div className="app-topbar">
        <button
          ref={menuButton}
          type="button"
          className="btn btn-ghost"
          aria-expanded={navOpen}
          aria-controls="app-sidebar"
          onClick={() => setNavOpen((o) => !o)}
        >
          {navOpen ? copy.shell.menuClose : copy.shell.menuOpen}
        </button>
        <BrandLogo height={32} />
      </div>
      {navOpen ? <button type="button" className="nav-backdrop" aria-label={copy.shell.menuClose} onClick={() => setNavOpen(false)} /> : null}
      <aside id="app-sidebar" className={navOpen ? "app-sidebar is-open" : "app-sidebar"}>
        <Link href="/" className="sidebar-brand" aria-label={`${copy.productName} home`}>
          <BrandLogo height={40} />
        </Link>
        <span className="environment-label">{copy.shell.environmentLabel}</span>
        {mode === "demo" ? (
          <>
            <label className="persona-label" htmlFor="persona">
              {copy.primitives.shell.personaLabel}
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
          </>
        ) : (
          <div className="account-block">
            <p className="persona-label">{copy.auth.account.signedInAs}</p>
            <p className="account-persona" data-role={role}>{copy.personas[persona]}</p>
            {memberships.length > 1 ? (
              <>
                <label className="persona-label" htmlFor="active-org">
                  {copy.auth.account.organisation}
                </label>
                <select id="active-org" className="persona-select" value={orgId} onChange={(e) => setActiveOrgId(e.target.value)}>
                  {memberships.map((m) => (
                    <option key={m.org_id} value={m.org_id}>
                      {m.org_name ?? m.org_id}
                    </option>
                  ))}
                </select>
              </>
            ) : null}
            <button type="button" className="btn btn-ghost" onClick={() => void signOut()}>
              {copy.auth.account.signOut}
            </button>
          </div>
        )}
        <div className="field nav-search">
          <label htmlFor="nav-search">{copy.shell.navSearchLabel}</label>
          <input id="nav-search" type="search" value={navQuery} onChange={(e) => setNavQuery(e.target.value)} autoComplete="off" />
        </div>
        <nav className="sidebar-nav" aria-label={copy.primitives.shell.navLabel}>
          {groups.length === 0 ? <p className="muted">{copy.shell.navNoMatch}</p> : null}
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
                    aria-current={active ? "page" : undefined}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <p className="sidebar-env-note">{copy.shell.syntheticFooter}</p>
        {mode === "demo" ? <p className="sidebar-note">{copy.primitives.shell.authNote}</p> : null}
      </aside>
      <main id="main-content" tabIndex={-1} className="app-main">
        {sessionExpired ? (
          <div className="error-banner session-banner" role="alert">
            {copy.primitives.shell.sessionExpired}{" "}
            <button type="button" className="btn btn-ghost" onClick={resetDemoSession}>
              {copy.primitives.shell.sessionReset}
            </button>
          </div>
        ) : null}
        <div className="app-main-inner">
          {currentGroup ? (
            <span className="section-eyebrow">{currentGroup.label.toUpperCase()}</span>
          ) : null}
          {currentGroup && currentLink && currentLink.href !== "/" ? (
            <nav className="breadcrumb" aria-label={copy.primitives.shell.breadcrumbLabel}>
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
