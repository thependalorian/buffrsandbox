import { PLATFORM_OPERATOR_ORG_ID } from "./platform";

export const copy = {
  productName: "buffr sandbox",
  appTagline: "Technical sandbox for banks, fintechs, and regulators",
  gatewayDown:
    "Application programming interface gateway unreachable. Start services (gateway on :3000) or check NEXT_PUBLIC_API_URL.",
  emptyGeneric: "Nothing here yet.",
  personas: {
    FINTECH: "Fintech or third party provider",
    HOST_BANK: "Host bank",
    REGULATOR: "Regulator",
    VENDOR: "Vendor",
    OPERATOR: "Platform operator",
  },
  nav: {
    home: "Home",
    apply: "Apply",
    lifecycle: "Lifecycle",
    tpp: "Third party provider / Open banking",
    data: "Synthetic data",
    marketplace: "Marketplace",
    workspaces: "Workspaces",
    observation: "Observation Deck",
    institutions: "Institutions",
    audit: "Audit trail",
    notifications: "Notifications",
    economics: "Economics",
    npsRoadmap: "National Payment System 2030",
    namqr: "NAMQR",
    dlt: "Distributed ledger sandbox",
    ml: "Machine learning sandbox",
    tokenisation: "Tokenisation",
  },
  // Buffr HQ (apps/web/app/hackathons/) — a separate hackathon platform, not a
  // Sandbox feature. Host-agnostic tone throughout: "an event"/"your event",
  // never "the event" — any bank, fintech, or independent organiser can host.
  hackathon: {
    nav: {
      events: "Events",
      hostAnEvent: "Host an event",
      aboutHq: "About HQ",
      switchToSandbox: "Switch to Sandbox",
    },
    home: {
      heroHeadline: "Step into the venue. Skip the submission form.",
      heroSub:
        "Buffr HQ runs hackathons in a real spatial venue. Browse an event, join a team, and walk in before you write a line of code.",
      browseCta: "Browse events",
      hostCta: "Host an event",
      liveNowTitle: "Live now",
      liveNowEmpty: "No events are open right now. Check back soon, or host your own.",
      howItWorksTitle: "How it works",
      howItWorksSteps: [
        { title: "Register", body: "Sign up for an event in minutes." },
        { title: "Team up", body: "Create or join a team before the event starts." },
        { title: "Build", body: "Work inside a real spatial venue instead of a video call." },
        { title: "Judged live", body: "Judges score in the open, and rankings update as scores come in." },
      ],
      venueShowcaseTitle: "A venue, not a video call",
      venueShowcaseSub: "This is a live render of a real event space, not a screenshot.",
      gamificationTitle: "Progress you can see",
      statsTitle: "Across every event hosted on Buffr HQ",
      finalCtaTitle: "Ready to take part?",
    },
    register: {
      title: "Register",
      teamStepTitle: "Find your team",
      avatarStepTitle: "Pick your avatar",
      enterVenueCta: "Enter venue",
    },
  },
} as const;

export type PersonaId = keyof typeof copy.personas;

export const PERSONA_DEFAULTS: Record<
  PersonaId,
  { orgId: string; userId: string; role: string }
> = {
  FINTECH: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "demo-fintech",
    role: "FINTECH_USER",
  },
  HOST_BANK: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "demo-bank",
    role: "BANK_OPS",
  },
  REGULATOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "demo-regulator",
    role: "REGULATOR",
  },
  VENDOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "demo-vendor",
    role: "VENDOR",
  },
  OPERATOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "a0000000-0000-4000-8000-000000000201",
    role: "PLATFORM_ADMIN",
  },
};
