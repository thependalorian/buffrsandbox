"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandLogo } from "./BrandLogo";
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
    id: "operate",
    label: "Operate",
    links: [
      { href: "/", label: copy.nav.home },
      { href: "/apply", label: copy.nav.apply, personas: ["FINTECH", "OPERATOR"] },
      {
        href: "/lifecycle",
        label: copy.nav.lifecycle,
        personas: ["FINTECH", "HOST_BANK", "REGULATOR", "OPERATOR"],
      },
      {
        href: "/tpp",
        label: copy.nav.tpp,
        personas: ["FINTECH", "OPERATOR"],
      },
      {
        href: "/nps",
        label: "National Payment System",
        personas: ["OPERATOR", "HOST_BANK", "REGULATOR", "FINTECH"],
      },
      {
        href: "/namqr",
        label: copy.nav.namqr,
        personas: ["FINTECH", "HOST_BANK", "OPERATOR"],
      },
      {
        href: "/dlt",
        label: copy.nav.dlt,
        personas: ["FINTECH", "HOST_BANK", "OPERATOR", "REGULATOR"],
      },
      {
        href: "/ml",
        label: copy.nav.ml,
        personas: ["FINTECH", "HOST_BANK", "OPERATOR", "REGULATOR"],
      },
      {
        href: "/tokenisation",
        label: copy.nav.tokenisation,
        personas: ["FINTECH", "HOST_BANK", "OPERATOR", "REGULATOR"],
      },
      {
        href: "/economics",
        label: copy.nav.economics,
        personas: ["OPERATOR", "HOST_BANK", "REGULATOR", "FINTECH"],
      },
      {
        href: "/nps-roadmap",
        label: copy.nav.npsRoadmap,
        personas: ["OPERATOR", "HOST_BANK", "REGULATOR"],
      },
      {
        href: "/workspaces",
        label: copy.nav.workspaces,
        personas: ["FINTECH", "HOST_BANK", "VENDOR", "OPERATOR"],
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
        personas: ["FINTECH", "HOST_BANK", "VENDOR", "OPERATOR"],
      },
      {
        href: "/marketplace",
        label: copy.nav.marketplace,
        personas: ["VENDOR", "HOST_BANK", "FINTECH", "OPERATOR"],
      },
      {
        href: "/institutions",
        label: copy.nav.institutions,
        personas: ["HOST_BANK", "OPERATOR", "FINTECH"],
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
        personas: ["REGULATOR", "OPERATOR", "HOST_BANK"],
      },
      {
        href: "/notifications",
        label: copy.nav.notifications,
        personas: ["OPERATOR", "REGULATOR", "HOST_BANK", "FINTECH"],
      },
    ],
  },
  {
    id: "programme",
    label: "Programme",
    links: [{ href: "/hackathons", label: copy.nav.hackathons }],
  },
];

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname.startsWith(href);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { persona, setPersona } = useApi();

  const groups = NAV_GROUPS.map((g) => ({
    ...g,
    links: g.links.filter((l) => !l.personas || l.personas.includes(persona)),
  })).filter((g) => g.links.length > 0);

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
      <div className="app-main">
        <div className="app-main-inner">{children}</div>
      </div>
    </div>
  );
}
