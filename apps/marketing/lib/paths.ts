import type { PathContent, PathKey } from "./copy/types";

/** Test-path diagrams. Conceptual paths are labelled as illustrations. */
export const paths: Record<PathKey, PathContent> = {
  home: {
    label: "From a question to evidence",
    caption: "The platform records evidence. It does not make a regulatory decision.",
    steps: [
      { title: "01 — Ask", body: "Define the product, scenario or question you want to explore.", icon: "search" },
      { title: "02 — Test", body: "Work with synthetic data and simulated services in the available environment.", icon: "flask" },
      { title: "03 — Inspect", body: "Review the response, including failures and limitations.", icon: "eye" },
      { title: "04 — Record", body: "Bring relevant results together as evidence for further review.", icon: "clipboard" },
    ],
  },
  journey: {
    label: "From idea to review",
    caption: "Exact steps depend on the product, environment and any applicable supervisor process.",
    steps: [
      {
        id: "eligibility",
        title: "01 — Describe what you want to test",
        body: "Explain your product, the question you want to answer and the systems or scenarios relevant to it. An innovator organisation needs an active profile before a sandbox application is submitted.",
        icon: "doc",
      },
      {
        title: "02 — Prepare the application",
        body: "Complete the applicable information and evidence requirements. A completed checklist is not an approval.",
        icon: "clipboard",
      },
      {
        title: "03 — Explore the available environment",
        body: "When the relevant workspace and services are available, use synthetic data and simulated interfaces to run your test. Workspace availability depends on provisioning and access.",
        icon: "code",
      },
      {
        title: "04 — Inspect and record the result",
        body: "Review what happened, including unexpected responses and limitations. Bring relevant evidence together for the people authorised to review it.",
        icon: "eye",
      },
      {
        title: "05 — Review and next steps",
        body: "Where a supervisor is involved, the supervisor keeps its own process and decisions. The platform does not grant a licence or authorise a product to operate.",
        icon: "shield",
        human: true,
      },
    ],
  },
  payments: {
    label: "Payment states",
    caption: "Conceptual sequence. Accepted is not settled. Actual states depend on the simulated rail.",
    steps: [
      { title: "Initiated", body: "The payment request enters the simulated flow.", icon: "upload" },
      { title: "Accepted", body: "Checks pass. Accepted is not settled.", icon: "check" },
      { title: "Cleared", body: "Namclear batch or IPN instant clearing applies where the flow exposes it.", icon: "flow" },
      { title: "Settled", body: "NISS or SADC-RTGS settlement completes in the simulation only. Settled rows are never edited.", icon: "bank" },
    ],
  },
  sandboxes: {
    label: "Lessons from the five studied sandboxes",
    caption: "From the owner's independent research of FCA, MAS, ASIC, ADGM and HKMA.",
    steps: [
      {
        title: "FCA — synthetic first",
        body: "Broad fintech themes: open banking, payments, retail lending, insurance, AI and RegTech. A permanent synthetic Digital Sandbox lets firms test before live customer data. Crypto is secondary here.",
        icon: "flask",
      },
      {
        title: "MAS — interfaces and speed",
        body: "Payments, lending, insurance and wealth. APIX for bank and market interfaces. Sandbox Express for lower-risk cases. Crypto is not the headline.",
        icon: "flow",
      },
      {
        title: "ASIC — caps and consumer duty",
        body: "Licensing-relief testing under hard client and exposure caps. Consumer protection stays in force. Open banking and Consumer Data Right. Not a crypto programme.",
        icon: "shield",
      },
      {
        title: "ADGM — open entry, then licence",
        body: "International entry without a local base. Community, testing and licence in sequence. Clear digital-assets and crypto focus, plus Islamic fintech.",
        icon: "bank",
      },
      {
        title: "HKMA — rails and sponsors",
        body: "Bank-sponsored pilots, real-time payment rails and cross-border tests with mainland China. CBDC work sits beside the supervisory sandbox.",
        icon: "route",
      },
    ],
  },
  dpi: {
    label: "Digital public infrastructure in the sandbox",
    caption: "Simulated public services. No live connection to national registers or the real Root CA.",
    steps: [
      {
        title: "Identity",
        body: "Synthetic e-KYC: verify a person, return match or failure states, and keep a review trail.",
        icon: "id",
      },
      {
        title: "Registers",
        body: "Population-register and company-registry checks against invented records, including awkward mismatches.",
        icon: "database",
      },
      {
        title: "Consent and data exchange",
        body: "Named scopes, expiry, revoke and share credential classes such as identity results and tax certificates.",
        icon: "key",
      },
      {
        title: "Electronic trust",
        body: "Accreditation, certificate issuance and e-signature rehearsal shaped on the Electronic Transactions Act and CRAN's Root CA model, kept off the live hierarchy.",
        icon: "lock",
      },
    ],
  },
  world: {
    label: "How the payment system connects",
    caption: "Five-layer national payment model the sandbox rehearses. Simulation only.",
    steps: [
      {
        title: "A — Actors",
        body: "Banks, payment service providers, e-money issuers, third parties, merchants, agents and end users, each with status and permissions.",
        icon: "user",
      },
      {
        title: "B — Instruments and channels",
        body: "Account-to-account, card, e-money, QR, USSD, agent and web channels, with consent and step-up authentication.",
        icon: "route",
      },
      {
        title: "C — Clearing and switching",
        body: "Namclear batch clearing with cut-offs, IPN as the always-on instant switch, and the card switch kept apart.",
        icon: "flow",
      },
      {
        title: "D — Settlement and finality",
        body: "NISS for domestic settlement and SADC-RTGS for regional legs. Settled is final. A correction is a new reverse row.",
        icon: "bank",
      },
      {
        title: "E — Oversight and obligations",
        body: "Fee caps, incident clocks and strategy checks as data. The Observation Deck shows evidence. Nothing auto-licences.",
        icon: "eye",
        human: true,
      },
    ],
  },
  review: {
    label: "From a possible issue to a human decision",
    caption: "A finding is published only after named human approval.",
    steps: [
      { title: "1. Examine the material", body: "A configured deterministic baseline identifies potential findings against the available corpus.", icon: "search" },
      { title: "2. Check the source", body: "A finding is checked against the cited material and its recorded context.", icon: "doc" },
      {
        title: "3. Review",
        body: "An authorised person approves, rejects or requests refinement.",
        icon: "user",
        human: true,
      },
      {
        title: "4. Publish only after approval",
        body: "A finding is not published without the required named human approval.",
        icon: "shield",
        human: true,
      },
    ],
  },
  apply: {
    label: "Prepare, then apply",
    caption: "Submission is not approval.",
    steps: [
      { title: "Organisation", body: "Create or update your innovator profile.", icon: "bank" },
      { title: "Product", body: "Describe what you are building in plain language.", icon: "code" },
      { title: "Question", body: "State what you want to learn and why it matters.", icon: "search" },
      { title: "Submit", body: "Complete the application in the console when ready.", icon: "upload" },
    ],
  },
};
