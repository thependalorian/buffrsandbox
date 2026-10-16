import { PLATFORM_OPERATOR_ORG_ID } from "./platform";

export const copy = {
  productName: "buffr sandbox",
  appTagline: "Technical sandbox for banks, innovators, and regulators",
  gatewayDown:
    "Can't reach the sandbox right now. Try again shortly, or contact your sandbox operator if this continues.",
  emptyGeneric: "Nothing here yet.",
  personas: {
    INNOVATOR: "Innovator (fintech or third party provider)",
    HOST: "Host",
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
    credentials: "Credentials",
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
    risk: "Risk cases",
    dispute: "Disputes",
    ledger: "Product ledger",
    policy: "Policy as code",
    atm: "ATM network",
    infrastructure: "USF infrastructure",
    digitalId: "Digital ID",
    consents: "Consents",
    openBanking: "Open banking access",
    registry: "National registry",
    regulatoryStatus: "Regulatory status",
    digitalTrust: "Digital trust (PKI)",
    dpiJourney: "DPI journey",
    platformAdmin: "Platform operator",
  },
  registry: {
    subjectsTitle: "Registered subjects",
    subjectsHelp: "Synthetic people in the simulated population register. The identity number is hashed on arrival and is never shown or stored.",
    subjectsEmpty: "No subjects registered yet.",
    registerTitle: "Register a subject",
    registerHelp: "Use a made-up identity number. The simulation is not connected to any government register.",
    reviewTitle: "Death signal review",
    reviewHelp: "A signal holds payments to the person. A named operator then confirms the death or disputes the signal, and must write down why.",
    reviewEmpty: "No death signal is waiting for a decision.",
    clearanceHelp: "Payment clearance combines the register answer with proof of life. Every reason that blocks payment is listed.",
    geoTitle: "Census geography",
    geoHelp: "The 2023 census regions and constituencies the address check uses.",
    returnTitle: "Signed population return",
    returnHelp: "Population by region from the loaded census, signed by key management so a recipient can check it has not been changed.",
    notice: "Simulation with synthetic subjects only.",
  },
  openBanking: {
    consentsTitle: "Access you approved",
    consentsHelp: "Each row is a third party that can read or act on your bank accounts. Revoking ends access at once, including every token it holds.",
    consentsEmpty: "You have not approved any third party yet.",
    receiptHelp: "A receipt is signed when you approve. Verify checks that it has not been changed since.",
    clientsTitle: "Registered third party clients",
    clientsHelp: "A client is pending until a platform administrator activates it. Only active clients can request tokens.",
    clientsEmpty: "No client registered for this organisation.",
    registerTitle: "Register a client",
    registerHelp: "Secret clients get a secret once; keep it. Signed-assertion clients register a public key (a JSON Web Key with a kid).",
    secretShownOnce: "Shown once. Store it now: it cannot be shown again.",
    discoveryTitle: "Issuer metadata and keys",
    discoveryHelp: "What a third party reads to integrate: endpoints, supported methods, and the public keys that verify ID tokens.",
  },
  lifecycle: {
    requirementsTitle: "Application checklist",
    requirementsHelp:
      "Each item needs evidence before the application goes to review. A complete checklist admits no one. The regulator decides.",
    requirementsEmpty: "No checklist yet. Assign NAMFISA to load its Stage 1 items.",
    requirementsBlocked: "Submission is blocked until every required item has evidence.",
    safeguardsTitle: "Testing agreement safeguards",
    safeguardsHelp:
      "NAMFISA caps a test at 24 months. The regulator sets these limits and the sandbox enforces them.",
    safeguardsEmpty: "No testing agreement signed yet.",
    reportsTitle: "Progress reports",
    reportsHelp:
      "Periodic reports cover Stage 5 and the final report covers Stage 6. A report past its due date shows as late. Exit needs an accepted final report.",
    reportsEmpty: "No reports scheduled.",
    eligibilityNote:
      "Demo scores of 70 on every dimension. The result is advice for the regulator and decides nothing.",
    exitPathLabel: "Exit path",
  },
  financialIntelligence: {
    strTitle: "Suspicious transaction report drafts",
    strHelp:
      "Drafts start from escalated AML cases. A reviewer approves each one before a simulated submission. Nothing here goes to the Financial Intelligence Centre.",
    strRestricted:
      "Regulators and platform admins see these drafts. Showing a draft to the customer would count as tipping-off.",
    strEmpty: "No drafts. Escalate an AML case, then draft a report from its card.",
    demoTrust: "Demo mode: the sandbox has not verified your role. Sign in with a session to enforce access.",
    narrativeLabel: "Narrative (why this activity looks suspicious). Used for new drafts and when you mark a draft ready.",
    strErrors: {
      narrative_required_before_ready: "Write a narrative above, then mark the draft ready again.",
      review_reason_required: "Enter a review reason before you approve.",
      invalid_transition: "Someone moved this report on since the page loaded. The list now shows its current status.",
      str_already_exists_for_case: "This case already has a report draft. Work on the draft in the list below.",
    } as Record<string, string>,
    screeningTitle: "Sanctions screening",
    screeningHelp:
      "Checks a name against a synthetic test list of invented names. Use the check to test your screening flow, not to clear real customers.",
  },
  microlending: {
    title: "Microlending conduct check",
    help:
      "Tests product terms against the Microlending Act 2018, the 30% finance charge ceiling (General Notice 571 of 2018) and the penalty interest limit (Government Notice 263 of 2018). Treat the result as advice for your own review. NAMFISA makes the decisions.",
  },
  cohortKpis: {
    title: "Cohort measures",
    description: "Applications, active tests, testing time used against each cohort's limit, and progress reports, grouped by cohort.",
    empty: "No applications yet",
    emptyDetail: "Cohort measures appear once an application has been created.",
    columns: ["Cohort", "Applications", "Active tests", "Testing agreements", "Longest test (months)", "Limit (months)", "Over limit", "Reports late", "Complaints"],
  },
} as const;

export type PersonaId = keyof typeof copy.personas;

export const PERSONA_DEFAULTS: Record<
  PersonaId,
  { orgId: string; userId: string; role: string }
> = {
  INNOVATOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "a0000000-0000-4000-8000-000000000202",
    role: "INNOVATOR_USER",
  },
  HOST: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "a0000000-0000-4000-8000-000000000203",
    role: "HOST_OPS",
  },
  REGULATOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "a0000000-0000-4000-8000-000000000204",
    role: "REGULATOR",
  },
  VENDOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "a0000000-0000-4000-8000-000000000205",
    role: "VENDOR",
  },
  OPERATOR: {
    orgId: PLATFORM_OPERATOR_ORG_ID,
    userId: "a0000000-0000-4000-8000-000000000201",
    role: "PLATFORM_ADMIN",
  },
};
