import Link from "next/link";
import { BrandLogo } from "@buffrsandbox/ui";
import { APP_URL } from "../lib/urls";

const HOW_IT_WORKS_LINKS = [
  { href: "/how-it-works", label: "Journey overview" },
  { href: "/eligibility", label: "Eligibility and tracks" },
];

const AUDIENCE_LINKS = [
  { href: "/for/banks", label: "For banks" },
  { href: "/for/innovators", label: "For innovators" },
  { href: "/for/regulators", label: "For regulators" },
  { href: "/for/vendors", label: "For vendors" },
  { href: "/partners", label: "Partners" },
];

const RESOURCE_LINKS = [
  { href: "/resources", label: "Docs and hosts" },
  { href: "/open-banking", label: "Open banking" },
  { href: "/news", label: "News" },
  { href: "/success-stories", label: "Success stories" },
];

function NavMenu({
  label,
  links,
}: {
  label: string;
  links: Array<{ href: string; label: string }>;
}) {
  return (
    <details className="nav-menu">
      <summary>{label}</summary>
      <div className="nav-menu-panel">
        {links.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
      </div>
    </details>
  );
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" aria-label="buffr sandbox home">
          <BrandLogo height={36} />
        </Link>
        <nav className="site-nav" aria-label="Primary">
          <NavMenu label="How it works" links={HOW_IT_WORKS_LINKS} />
          <Link href="/sandbox">The Sandbox</Link>
          <Link href="/reglens">RegLens</Link>
          <NavMenu label="Audiences" links={AUDIENCE_LINKS} />
          <NavMenu label="Resources" links={RESOURCE_LINKS} />
          <Link className="btn btn-primary" href={`${APP_URL}/apply`}>
            Apply
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <BrandLogo height={32} />
          <p style={{ marginTop: "0.75rem" }}>
            Built for Bank of Namibia, NAMFISA, and Communications Regulatory
            Authority process. Shared digital infrastructure, independent
            decisions.
          </p>
          <p style={{ marginTop: "0.5rem" }}>
            Supervisors keep independent decisions. Buffr supplies shared
            infrastructure where mandates overlap.
          </p>
        </div>
        <div>
          <h2>Product</h2>
          <p>
            <Link href="/sandbox">The Sandbox</Link>
          </p>
          <p>
            <Link href="/how-it-works">How it works</Link>
          </p>
          <p>
            <Link href="/eligibility">Eligibility</Link>
          </p>
          <p>
            <Link href="/reglens">Buffr RegLens</Link>
          </p>
          <p>
            </p>
          <p>
            <Link href="/sandbox/observation">Observation Deck</Link>
          </p>
          <p>
            <Link href="/apply">Apply</Link>
          </p>
          <p>
            <a href={APP_URL}>Open app</a>
          </p>
        </div>
        <div>
          <h2>Audiences</h2>
          {AUDIENCE_LINKS.map((item) => (
            <p key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </p>
          ))}
        </div>
        <div>
          <h2>Resources</h2>
          {RESOURCE_LINKS.map((item) => (
            <p key={item.href}>
              <Link href={item.href}>{item.label}</Link>
            </p>
          ))}
          <p>sandbox.buffr.ai</p>
          <p>app.sandbox.buffr.ai</p>
          <p>docs.sandbox.buffr.ai</p>
        </div>
        <div>
          <h2>Legal</h2>
          <p>
            <Link href="/privacy">Privacy policy</Link>
          </p>
          <p>
            <Link href="/terms">Terms and conditions</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
