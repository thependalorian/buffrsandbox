import type { LinkItem } from "./types";

/** One link set. The header and the footer Explore column both use subsets of the same IA. */
export const primaryNav: LinkItem[] = [
  { label: "Sandbox", href: "/sandbox" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Workspaces", href: "/sandbox/workspaces" },
  { label: "For innovators", href: "/for/innovators" },
  { label: "For supervisors", href: "/for/supervisors" },
  { label: "RegLens", href: "/reglens" },
  { label: "About", href: "/about" },
];

export const footerExplore: LinkItem[] = [
  { label: "Sandbox", href: "/sandbox" },
  { label: "How it works", href: "/how-it-works" },
  { label: "Workspaces", href: "/sandbox/workspaces" },
  { label: "RegLens", href: "/reglens" },
];

export const footerFor: LinkItem[] = [
  { label: "Innovators", href: "/for/innovators" },
  { label: "Supervisors", href: "/for/supervisors" },
];

export const footerProject: LinkItem[] = [
  { label: "About", href: "/about" },
  { label: "Prepare to apply", href: "/apply" },
];

export const chrome = {
  skip: "Skip to main content",
  homeLabel: "Buffr Sandbox home",
  mainNav: "Main navigation",
  mobileNav: "Mobile navigation",
  menu: "Menu",
  closeMenu: "Close menu",
  applyCta: "Prepare to apply",
  contact: "Contact",
  footerNav: "Footer navigation",
  footerDescription:
    "A shared digital sandbox for synthetic data, open banking, simulated national payment rails and digital public infrastructure. Supervisors keep the regulatory sandbox.",
  footerExplore: "Explore",
  footerFor: "For",
  footerProject: "Project",
  footerBoundary: "Sandbox simulations only. Evidence is not a licence.",
  nextStep: "Next step",
  whoItsFor: "Who it is for",
};

export const applyCopy = {
  eyebrow: "Application access",
  title: "Continue to the application",
  body: "The application itself is filed in the Buffr Sandbox console.",
  action: "Continue to the application",
  missing:
    "The application destination is not configured on this site. Contact the platform operator through an existing, verified contact channel.",
};

export const shotCopy = {
  emptyTitle: "Screenshot to come",
  emptyBody:
    "Example screen. Synthetic data, not a live national system. A labelled frame stays here until a capture is added.",
  illustrationTag: "Illustration",
  exampleTag: "Example · synthetic data",
};

/** Flow illustrations drawn in code for views no capture shows. */
export const flowCopy: Record<
  "consent" | "rail",
  { steps: { label: string; note: string }[]; outcomesTitle: string; outcomes: string[]; footnote: string }
> = {
  consent: {
    steps: [
      { label: "Request", note: "Asks for named data" },
      { label: "Consent", note: "Holder decides" },
      { label: "Account information", note: "Only consented data" },
    ],
    outcomesTitle: "Four end states",
    outcomes: ["Granted", "Refused", "Revoked", "Expired"],
    footnote: "Synthetic accounts.",
  },
  rail: {
    steps: [
      { label: "Accepted", note: "Bank or TPP checks pass" },
      { label: "Cleared", note: "Namclear batch or IPN instant" },
      { label: "Settled", note: "NISS or SADC-RTGS, final" },
    ],
    outcomesTitle: "A reversal is new",
    outcomes: ["Original stays on record", "Reversal recorded beside it"],
    footnote: "Simulated national payment rails.",
  },
};

export const layerCopy = {
  layers: [
    { label: "Regulatory process", note: "Each supervisor", shared: false },
    { label: "Testing", note: "Shared", shared: true },
    { label: "Supervision", note: "Each supervisor", shared: false },
    { label: "Policy analysis", note: "Human reviewed", shared: false },
  ],
  caption: "Assurance runs through every layer. A named person approves.",
};

export const mapCopy = {
  label: "The simulated national stack",
  caption: "Simulated services and boundaries. Nothing here connects to live national infrastructure.",
  /** Grouped for hierarchy: domain band, then surfaces. Not a flat equal grid. */
  groups: [
    {
      title: "Data and open banking",
      nodes: [
        { label: "Synthetic data", note: "Customers, accounts, merchants, transactions" },
        { label: "Open banking", note: "Consent, AIS, PIS, CoF, CoP" },
      ],
    },
    {
      title: "Rails and channels",
      nodes: [
        { label: "Namclear", note: "Batch clearing with Windhoek cut-offs" },
        { label: "IPN", note: "Instant Payments Namibia always-on switch" },
        { label: "NISS and SADC-RTGS", note: "Domestic and regional settlement" },
        { label: "Channels", note: "NAMQR, ATM and related surfaces" },
      ],
    },
    {
      title: "Digital public infrastructure",
      nodes: [
        { label: "Digital identity", note: "Synthetic e-KYC match and failure states" },
        { label: "BIPA", note: "Company registry checks against invented entities" },
        { label: "NSA registers", note: "Population-register checks against invented records" },
        { label: "Electronic trust", note: "PKI, certificates, e-signature" },
      ],
    },
    {
      title: "Build and revenue surfaces",
      nodes: [
        { label: "Workspaces", note: "Governed browser test environments" },
        { label: "Marketplace", note: "Listings, evaluations, scorecards" },
        { label: "Revenue chain", note: "Tax, customs, e-invoicing rehearsal" },
      ],
    },
    {
      title: "Review and evidence",
      nodes: [
        { label: "Observation", note: "Supervisor evidence view" },
        { label: "Evidence and policy", note: "Packs, exit records, human-reviewed sludge" },
      ],
    },
  ],
};
