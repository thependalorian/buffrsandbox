"use client";

import { useEffect, useId, useState, type ReactNode } from "react";
import Link from "next/link";
import styles from "./marketing.module.css";
import { BrandLockup } from "./BrandLockup";
import {
  applyCopy,
  chrome,
  footerExplore,
  footerFor,
  footerProject,
  flowCopy,
  layerCopy,
  mapCopy,
  primaryNav,
  shotCopy,
} from "../../lib/copy/chrome";
import { marketingPages } from "../../lib/copy/pages";
import type { LinkItem, PageContent, Section, ShotKey, Visual } from "../../lib/copy/types";
import { paths } from "../../lib/paths";
import { shotRatios, shots } from "../../lib/shots";
import { Icon } from "./icons";
import { logoForLabel } from "../../lib/logos";
import type { IconName } from "./icons";

function ActionLink({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "text";
}) {
  const className =
    variant === "primary"
      ? `${styles.button} ${styles.buttonPrimary}`
      : variant === "secondary"
        ? `${styles.button} ${styles.buttonSecondary}`
        : styles.textLink;
  const content =
    variant === "text" ? (
      <>
        {children}
        <span aria-hidden="true">{" →"}</span>
      </>
    ) : (
      <>
        {children}
        <span aria-hidden="true">{" →"}</span>
      </>
    );
  if (href.startsWith("mailto:") || href.startsWith("http")) {
    return (
      <a href={href} className={className}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {content}
    </Link>
  );
}

function ProductExhibit({ shotKey }: { shotKey: ShotKey }) {
  const shot = shots[shotKey];
  const ratio = shotRatios[shot.ratio];
  return (
    <figure className={styles.exhibit}>
      <div className={styles.exhibitFrame} style={{ aspectRatio: ratio }}>
        {shot.src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shot.src} alt={shot.alt} width={shot.width} height={shot.height} loading="lazy" />
        ) : (
          <div className={styles.emptyFrame} role="img" aria-label={shot.alt}>
            <p className={styles.emptyTitle}>{shotCopy.emptyTitle}</p>
            <p className={styles.emptyBody}>{shotCopy.emptyBody}</p>
          </div>
        )}
        <span className={styles.exhibitTag}>{shotCopy.exampleTag}</span>
      </div>
      <figcaption className={styles.exhibitCaption}>{shot.caption}</figcaption>
    </figure>
  );
}

function TestPath({ pathKey }: { pathKey: keyof typeof paths }) {
  const path = paths[pathKey];
  return (
    <div className={styles.testPath}>
      <p className={styles.visuallyHidden}>{path.label}. {path.caption}</p>
      <ol className={styles.pathSteps} aria-label={path.label}>
        {path.steps.map((step) => {
          const logo = logoForLabel(step.title);
          return (
            <li key={step.title} id={step.id} className={step.human ? styles.pathStepHuman : styles.pathStep}>
              <span className={logo ? `${styles.pathNode} ${styles.pathNodeLogo}` : styles.pathNode} aria-hidden="true">
                {logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logo.src} alt="" width={logo.width} height={logo.height} />
                ) : (
                  <Icon name={step.icon} />
                )}
              </span>
              <div>
                <p className={styles.pathTitle}>{step.title}</p>
                <p className={styles.pathBody}>{step.body}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className={styles.pathCaption}>
        <span className={styles.techLabel}>{shotCopy.illustrationTag}</span> {path.caption}
      </p>
    </div>
  );
}

function SandboxMap() {
  return (
    <figure className={styles.diagram} aria-label={mapCopy.label}>
      <div className={styles.mapGroups}>
        {mapCopy.groups.map((group) => (
          <div key={group.title} className={styles.mapGroup}>
            <p className={styles.mapGroupTitle}>{group.title}</p>
            <ul className={styles.mapNodes}>
              {group.nodes.map((node) => {
                const logo = logoForLabel(node.label);
                return (
                  <li key={node.label} className={logo ? styles.mapNodeWithLogo : undefined}>
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img className={styles.mapNodeLogo} src={logo.src} alt="" width={logo.width} height={logo.height} />
                    ) : null}
                    <div>
                      <strong>{node.label}</strong>
                      <span>{node.note}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <figcaption>
        <span className={styles.techLabel}>{shotCopy.illustrationTag}</span> {mapCopy.caption}
      </figcaption>
    </figure>
  );
}

function LayerDiagram() {
  return (
    <figure className={styles.diagram}>
      <ul className={styles.layerList} aria-label="Shared technical layer">
        {layerCopy.layers.map((layer) => (
          <li key={layer.label} className={layer.shared ? styles.layerShared : undefined}>
            <strong>{layer.label}</strong>
            <span>{layer.note}</span>
          </li>
        ))}
      </ul>
      <figcaption>
        <span className={styles.techLabel}>{shotCopy.illustrationTag}</span> {layerCopy.caption}
      </figcaption>
    </figure>
  );
}

function FlowDiagram({ kind }: { kind: "consent" | "rail" }) {
  const flow = flowCopy[kind];
  return (
    <figure className={styles.diagram}>
      <ol className={styles.flowSteps}>
        {flow.steps.map((step) => (
          <li key={step.label}>
            <strong>{step.label}</strong>
            <span>{step.note}</span>
          </li>
        ))}
      </ol>
      <p className={styles.flowOutcomes}>
        <strong>{flow.outcomesTitle}</strong> {flow.outcomes.join(" · ")}
      </p>
      <figcaption>
        <span className={styles.techLabel}>{shotCopy.illustrationTag}</span> {flow.footnote}
      </figcaption>
    </figure>
  );
}

function VisualBlock({ visual }: { visual: Visual }) {
  if (visual.kind === "exhibit") return <ProductExhibit shotKey={visual.key} />;
  if (visual.kind === "path") return <TestPath pathKey={visual.key} />;
  if (visual.kind === "map") return <SandboxMap />;
  if (visual.kind === "layers") return <LayerDiagram />;
  if (visual.kind === "flow") return <FlowDiagram kind={visual.key} />;
  return null;
}

function SectionMark() {
  return (
    <svg className={styles.sectionMark} width="92" height="10" viewBox="0 0 92 10" aria-hidden="true" focusable="false">
      <path d="M1 5h90" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="1" cy="5" r="2.5" fill="currentColor" />
      <circle cx="91" cy="5" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function SectionHeading({ section }: { section: Section }) {
  return (
    <header className={styles.sectionHeading}>
      <SectionMark />
      {section.eyebrow ? <p className={styles.eyebrow}>{section.eyebrow}</p> : null}
      <h2>{section.title}</h2>
      {section.body ? <p className={styles.lede}>{section.body}</p> : null}
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph.slice(0, 48)} className={styles.prose}>
          {paragraph}
        </p>
      ))}
    </header>
  );
}

function InstitutionMark({ label, icon }: { label: string; icon: IconName }) {
  const logo = logoForLabel(label);
  if (logo) {
    return (
      <span className={`${styles.capabilityIcon} ${styles.capabilityLogo}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo.src} alt="" width={logo.width} height={logo.height} />
      </span>
    );
  }
  return (
    <span className={styles.capabilityIcon}>
      <Icon name={icon} />
    </span>
  );
}

function CapabilityRows({ rows }: { rows: NonNullable<Section["rows"]> }) {
  return (
    <ul className={styles.capabilityList}>
      {rows.map((row) => (
        <li key={row.title} className={styles.capabilityRow}>
          <InstitutionMark label={row.title} icon={row.icon} />
          <div>
            <h3>{row.title}</h3>
            <p>{row.line}</p>
            {row.boundary ? <p className={styles.rowBoundary}>{row.boundary}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function AudiencePanels({ panels }: { panels: NonNullable<Section["panels"]> }) {
  return (
    <ul className={styles.audienceGrid}>
      {panels.map((panel) => (
        <li key={panel.id ?? panel.title} id={panel.id} className={styles.audiencePanel}>
          <span className={styles.capabilityIcon}>
            <Icon name={panel.icon} />
          </span>
          <h3>{panel.title}</h3>
          <p>{panel.line}</p>
          <ActionLink href={panel.link.href} variant="text">
            {panel.link.label}
          </ActionLink>
        </li>
      ))}
    </ul>
  );
}

function BoundaryCallouts({ callouts }: { callouts: string[] }) {
  return (
    <ul className={styles.calloutList}>
      {callouts.map((text) => (
        <li key={text} className={styles.boundaryCallout}>
          <Icon name="info" />
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

function FaqAccordion({ faq }: { faq: NonNullable<Section["faq"]> }) {
  return (
    <div className={styles.faqList}>
      {faq.map((item) => (
        <details key={item.question} className={styles.faqItem}>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

function SectionBlock({ section }: { section: Section }) {
  return (
    <section id={section.id} className={`${styles.section} ${section.tone === "soft" ? styles.sectionSoft : ""}`}>
      <div className={styles.container}>
        <SectionHeading section={section} />
        {section.visual ? (
          <div className={styles.sectionVisual}>
            <VisualBlock visual={section.visual} />
          </div>
        ) : null}
        {section.rows ? <CapabilityRows rows={section.rows} /> : null}
        {section.panels ? <AudiencePanels panels={section.panels} /> : null}
        {section.checks ? (
          <ul className={styles.checkList}>
            {section.checks.map((item) => (
              <li key={item}>
                <Icon name="check" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {section.faq ? <FaqAccordion faq={section.faq} /> : null}
        {section.callouts ? <BoundaryCallouts callouts={section.callouts} /> : null}
        {section.links?.length ? (
          <div className={styles.actions}>
            {section.links.map((link, i) => (
              <ActionLink key={link.href + link.label} href={link.href} variant={i === 0 ? "primary" : "text"}>
                {link.label}
              </ActionLink>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

function PageHero({ page }: { page: PageContent }) {
  return (
    <header className={styles.hero}>
      <div className={`${styles.container} ${page.visual ? styles.heroSplit : styles.heroSolo}`}>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>{page.eyebrow}</p>
          <h1>{page.headline}</h1>
          <p className={styles.lede}>{page.introduction}</p>
          <div className={styles.actions}>
            <ActionLink href={page.primary.href}>{page.primary.label}</ActionLink>
            {page.secondary ? (
              <ActionLink href={page.secondary.href} variant="secondary">
                {page.secondary.label}
              </ActionLink>
            ) : null}
          </div>
          <p className={styles.heroBoundary}>{page.boundary}</p>
        </div>
        {page.visual ? (
          <div className={styles.heroVisual}>
            <VisualBlock visual={page.visual} />
          </div>
        ) : null}
      </div>
    </header>
  );
}

function CTASection({
  closing,
}: {
  closing: NonNullable<PageContent["closing"]>;
}) {
  return (
    <section className={`${styles.section} ${styles.ctaSection}`} aria-label={chrome.nextStep}>
      <div className={styles.container}>
        <SectionMark />
        <h2>{closing.title}</h2>
        {closing.body ? <p className={styles.lede}>{closing.body}</p> : null}
        <div className={styles.actions}>
          <ActionLink href={closing.primary.href}>{closing.primary.label}</ActionLink>
          {closing.secondary ? (
            <ActionLink href={closing.secondary.href} variant="secondary">
              {closing.secondary.label}
            </ActionLink>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function ApplicationAccess() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
  if (!appUrl) {
    return (
      <section className={`${styles.section} ${styles.sectionSoft}`} aria-label={applyCopy.eyebrow}>
        <div className={styles.container}>
          <SectionMark />
          <p className={styles.eyebrow}>{applyCopy.eyebrow}</p>
          <h2>{applyCopy.title}</h2>
          <p className={styles.boundaryCalloutInline}>{applyCopy.missing}</p>
        </div>
      </section>
    );
  }
  return (
    <section className={`${styles.section} ${styles.sectionSoft}`} aria-label={applyCopy.eyebrow}>
      <div className={styles.container}>
        <SectionMark />
        <p className={styles.eyebrow}>{applyCopy.eyebrow}</p>
        <h2>{applyCopy.title}</h2>
        <p className={styles.lede}>{applyCopy.body}</p>
        <div className={styles.actions}>
          <a className={`${styles.button} ${styles.buttonPrimary}`} href={`${appUrl}/apply`}>
            {applyCopy.action}
            <span aria-hidden="true">{" →"}</span>
          </a>
        </div>
      </div>
    </section>
  );
}

function SiteHeader({ currentPath }: { currentPath: string }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const isRegLens = currentPath === "/reglens";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className={styles.siteHeader}>
      <div className={styles.headerInner}>
        <BrandLockup
          href={isRegLens ? "/reglens" : "/"}
          height={36}
          label={isRegLens ? "Buffr RegLens home" : chrome.homeLabel}
          text={isRegLens ? "RegLens" : "Sandbox"}
        />
        <nav className={styles.desktopNav} aria-label={chrome.mainNav}>
          <ul>
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={currentPath === item.href ? styles.navActive : undefined}
                  aria-current={currentPath === item.href ? "page" : undefined}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.headerActions}>
          <Link href="/apply" className={`${styles.button} ${styles.buttonPrimary} ${styles.headerCta}`}>
            {chrome.applyCta}
          </Link>
          <button
            type="button"
            className={styles.menuButton}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? "close" : "menu"} />
            <span className={styles.visuallyHidden}>{open ? chrome.closeMenu : chrome.menu}</span>
          </button>
        </div>
      </div>
      {open ? (
        <nav id={panelId} className={styles.mobileNav} aria-label={chrome.mobileNav}>
          <ul>
            {primaryNav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} onClick={() => setOpen(false)} aria-current={currentPath === item.href ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/apply" className={`${styles.button} ${styles.buttonPrimary}`} onClick={() => setOpen(false)}>
                {chrome.applyCta}
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function FooterColumn({ title, links }: { title: string; links: LinkItem[] }) {
  return (
    <div>
      <h2 className={styles.footerHeading}>{title}</h2>
      <ul>
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SiteFooter({ currentPath }: { currentPath: string }) {
  const isRegLens = currentPath === "/reglens";
  return (
    <footer className={styles.siteFooter}>
      <div className={styles.container}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <BrandLockup
              href={isRegLens ? "/reglens" : "/"}
              height={32}
              label={isRegLens ? "Buffr RegLens" : "Buffr Sandbox"}
              text={isRegLens ? "RegLens" : "Sandbox"}
            />
            <p>{chrome.footerDescription}</p>
          </div>
          <nav aria-label={chrome.footerNav} className={styles.footerNav}>
            <FooterColumn title={chrome.footerExplore} links={footerExplore} />
            <FooterColumn title={chrome.footerFor} links={footerFor} />
            <FooterColumn title={chrome.footerProject} links={footerProject} />
          </nav>
        </div>
        <p className={styles.footerBoundary}>{chrome.footerBoundary}</p>
      </div>
    </footer>
  );
}

function MarketingSite({ pageKey }: { pageKey: string }) {
  const page = marketingPages[pageKey];
  if (!page) {
    return (
      <main className={styles.page}>
        <p>Page not found.</p>
      </main>
    );
  }

  return (
    <div className={styles.page}>
      <a href="#main" className={styles.skip}>
        {chrome.skip}
      </a>
      <SiteHeader currentPath={page.path} />
      <main id="main">
        <PageHero page={page} />
        {page.sections.map((section) => (
          <SectionBlock key={section.id ?? section.title} section={section} />
        ))}
        {pageKey === "apply" ? <ApplicationAccess /> : null}
        {page.closing ? <CTASection closing={page.closing} /> : null}
      </main>
      <SiteFooter currentPath={page.path} />
    </div>
  );
}

/** Route modules import this name. */
export const MarketingPage = MarketingSite;

/** Kept for richness on open-banking if a page later asks for a flow diagram. */
function OpenBankingFlow() {
  return <FlowDiagram kind="consent" />;
}
