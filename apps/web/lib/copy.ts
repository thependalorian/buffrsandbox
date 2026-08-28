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
    hackathons: "Hackathons",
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
