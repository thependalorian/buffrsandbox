import type { LinkItem, PageContent } from "./types";

const apply: LinkItem = { label: "Prepare to apply", href: "/apply" };
const journey: LinkItem = { label: "See how it works", href: "/how-it-works" };
const sandbox: LinkItem = { label: "Explore the sandbox", href: "/sandbox" };
const supervisors: LinkItem = { label: "For supervisors", href: "/for/supervisors" };

const simulationOnly = "Simulation only. Evidence is not a licence.";

/** National workbench copy (owner brief 2026-11-10), reworded to the writing standard. */
export const marketingPages: Record<string, PageContent> = {
  home: {
    path: "/",
    title: "Test ideas. Build evidence.",
    description:
      "Explore a shared digital sandbox for synthetic data, simulated payments and reviewable evidence in Namibia. Supervisors keep the regulatory sandbox.",
    eyebrow: "A shared digital sandbox for Namibia",
    headline: "Test ideas. Build evidence.",
    introduction:
      "Explore financial products against synthetic data and simulated systems. Buffr Sandbox brings testing, results and evidence into one environment, without putting live customers or national infrastructure into the test.",
    primary: sandbox,
    secondary: { label: "See how it works", href: "/how-it-works" },
    boundary: simulationOnly,
    visual: { kind: "exhibit", key: "workspaceEditor" },
    sections: [
      {
        eyebrow: "A place to begin",
        title: "A good idea needs a useful test.",
        body: "Before a product reaches customers, its team needs to understand how it behaves: what happens when consent expires, a payment is delayed or a service returns an unexpected answer. Buffr Sandbox provides a place to rehearse selected scenarios and keep a record of what the test showed.",
        links: [sandbox],
      },
      {
        eyebrow: "The test path",
        title: "From a question to evidence.",
        body: "Start with what you need to learn. Use the sandbox to explore the behaviour, then review the result in context.",
        visual: { kind: "path", key: "home" },
        callouts: ["The platform records and presents evidence. It does not make a regulatory decision."],
        tone: "soft",
      },
      {
        eyebrow: "Inside the sandbox",
        title: "Test the parts which matter.",
        links: [{ label: "See what is in the sandbox", href: "/sandbox" }],
        rows: [
          {
            icon: "database",
            title: "Synthetic financial data",
            line: "Invented customers, accounts and transactions shaped on Namibian patterns.",
          },
          {
            icon: "key",
            title: "Open banking",
            line: "Consent, account information and payment initiation on the national open banking standard.",
          },
          {
            icon: "flow",
            title: "Payment rails",
            line: "Namclear, IPN, NISS and SADC-RTGS as simulations: accepted is not settled.",
          },
          {
            icon: "id",
            title: "Digital public infrastructure",
            line: "Synthetic identity, population and company registers, consent and electronic trust.",
          },
          {
            icon: "terminal",
            title: "Workspaces and evidence",
            line: "A browser workspace against those services, with results kept for review.",
          },
        ],
      },
      {
        eyebrow: "The workspace",
        title: "A working environment, not only a description.",
        body: "When workspace compute is available, an innovator opens a browser-based development environment and works against the synthetic data, open-banking services and simulated rails. The available tools depend on the workspace and its runtime status.",
        links: [{ label: "Explore workspaces", href: "/sandbox/workspaces" }],
        visual: { kind: "exhibit", key: "workspaceModes" },
        tone: "soft",
      },
      {
        eyebrow: "Observation and review",
        title: "The test is technical. The decision stays human.",
        body: "The Observation Deck brings application information, rail evidence and review work into an authorised view. RegLens examines regulatory and policy sludge across instruments. Each supervisor keeps its own statutory process and decisions.",
        links: [supervisors, { label: "Explore RegLens", href: "/reglens" }],
        visual: { kind: "exhibit", key: "observationDeck" },
      },
      {
        title: "One technical layer. Different questions.",
        tone: "soft",
        panels: [
          {
            icon: "user",
            title: "Innovators",
            line: "Test a product against data, rails and DPI, then prepare evidence.",
            link: { label: "For innovators", href: "/for/innovators" },
          },
          {
            icon: "shield",
            title: "Supervisors",
            line: "Use a shared technical layer while keeping your own decisions.",
            link: supervisors,
          },
          {
            icon: "bank",
            title: "Banks and institutions",
            line: "Evaluate products against simulated interfaces and payment states.",
            link: sandbox,
          },
          {
            icon: "store",
            title: "Vendors",
            line: "List products, run structural checks and support scorecards.",
            link: { label: "Explore the sandbox", href: "/sandbox#marketplace" },
          },
        ],
      },
      {
        eyebrow: "Reference comparison",
        title: "Compared with EMTECH.",
        body: "EMTECH provides central bank sandbox, compliance and digital cash software. Buffr Sandbox adapts the approach to Namibia with synthetic data, open banking and simulated rails.",
        rows: [
          {
            icon: "flow",
            title: "EMTECH",
            line: "Reference platform for central bank sandboxes, compliance and digital cash.",
          },
        ],
        tone: "soft",
      },
      {
        eyebrow: "Join the test",
        title: "Beta program and live demo.",
        body: "Apply to the beta program or request a live demo of the sandbox and its services.",
        tone: "soft",
        links: [
          { label: "Beta program", href: "https://web-ten-khaki-44.vercel.app/beta-program" },
          { label: "Live demo", href: "https://web-ten-khaki-44.vercel.app/live-demo" },
        ],
      },
      {
        eyebrow: "Evidence and governance",
        title: "Responsible AI and open interfaces.",
        body: "The platform publishes its AI limits, responsible AI principles and developer references. Review them before you rely on a result.",
        tone: "soft",
        links: [
          { label: "Responsible AI", href: "https://web-ten-khaki-44.vercel.app/responsible-ai" },
          { label: "Developer portal", href: "https://web-ten-khaki-44.vercel.app/developers" },
        ],
      },
      {
        eyebrow: "Status",
        title: "Built for a conversation Namibia holds together.",
        body: "Buffr Sandbox is the digital sandbox: shared technical testing infrastructure under a National Digital and Regulatory Sandbox Framework written for discussion with the Bank of Namibia, NAMFISA, CRAN and the Ministry responsible for ICT. The regulatory sandbox stays with each supervisor. The work is grounded in published instruments and the National Payment System Vision and Strategy 2030.",
        links: [{ label: "Why we are building this", href: "/about" }],
        visual: { kind: "map" },
      },
    ],
    closing: {
      title: "Bring the question you want to test.",
      body: "Explore what the sandbox covers and what to prepare before starting an application.",
      primary: apply,
      secondary: { label: "How it works", href: "/how-it-works" },
    },
  },

  sandbox: {
    path: "/sandbox",
    title: "The Sandbox",
    description: "Explore synthetic financial data, reference open banking, simulated payment systems and evidence tools.",
    eyebrow: "The sandbox",
    headline: "A place to test the system around your idea.",
    introduction:
      "A financial product depends on data, consent, identity and payment rails at once. Buffr Sandbox connects those pieces in one simulated national stack, shaped on Namibia's open banking standard, payment determinations and digital public infrastructure instruments.",
    primary: journey,
    boundary: "Sandbox simulations only. No live national infrastructure.",
    visual: { kind: "map" },
    sections: [
      {
        id: "data",
        eyebrow: "Synthetic data",
        title: "Work with invented data.",
        body: "Synthetic people, accounts, transactions and organisations support scenarios without real personal records. The FCA lesson applies here: synthetic data lets a firm test before it holds a live customer-data partnership.",
        visual: { kind: "exhibit", key: "dataNotebook" },
        checks: [
          "A customer with a synthetic account",
          "An account with a simulated failure condition",
          "An invented organisation for a business-verification scenario",
        ],
      },
      {
        id: "open-banking",
        eyebrow: "Open banking",
        title: "Consent, then account information and payment initiation.",
        body: "Reference services follow the national open banking standard: named consent scopes, account information and payment initiation. Confirmation of funds is a balance snapshot, not a reservation of money, and sits as a sandbox extension beside the core standard.",
        tone: "soft",
        visual: { kind: "flow", key: "consent" },
        rows: [
          { icon: "key", title: "Consent and authorisation", line: "Ask for named data and record the holder's decision." },
          { icon: "doc", title: "Account information", line: "Read only the data a consent covers." },
          { icon: "flow", title: "Payment initiation", line: "Start a simulated payment from a consented account." },
          {
            icon: "check",
            title: "Confirmation of funds and payee",
            line: "Sandbox extensions beside the core open banking services.",
          },
        ],
      },
      {
        id: "payments",
        eyebrow: "Payments",
        title: "Actors, channels, clearing, settlement, oversight.",
        body: "Open banking payment initiation sits on top of five layers: actors with status, instruments and channels (including QR and USSD), Namclear batch clearing and IPN instant switching, NISS and SADC-RTGS settlement, and oversight obligations. Accepted is not settled. A settled row is never edited. A correction is a new reverse instruction. Behaviour is grounded in published payment determinations and the National Payment System Vision and Strategy 2030.",
        visual: { kind: "path", key: "world" },
        rows: [
          { icon: "flow", title: "Namclear", line: "Batch clearing with Windhoek cut-offs." },
          { icon: "pulse", title: "IPN", line: "Always-on instant switch operated with Instant Payments Namibia." },
          { icon: "bank", title: "NISS and SADC-RTGS", line: "Domestic finality and regional settlement legs." },
        ],
      },
      {
        id: "identity",
        eyebrow: "Digital public infrastructure",
        title: "Identity, registers and electronic trust.",
        body: "Before money moves, a product often needs to prove who someone is and whether a business stands. The sandbox models synthetic e-KYC, population-register and company-registry checks, consent for credential classes, and electronic trust shaped on the Electronic Transactions Act and CRAN's Root CA model. Match, mismatch and unavailable states are first-class. Nothing connects to live registers or the real Root CA.",
        tone: "soft",
        visual: { kind: "path", key: "dpi" },
      },
      {
        id: "marketplace",
        eyebrow: "Marketplace",
        title: "List products and check declared interfaces.",
        body: "Vendor listings, evaluation workflows and scorecards sit beside the stack. Where an OpenAPI description is supplied, the sandbox validates structure against a configured baseline. A structural check is evidence about a declaration, not certification of a running service.",
      },
      {
        id: "governance",
        eyebrow: "Governance",
        title: "CBDC, tax and deterministic data.",
        body: "The sandbox now covers digital cash wallets and tokens, tax administration with configured rates, and deterministic synthetic data for repeatable tests.",
        tone: "soft",
      },
      {
        eyebrow: "Evidence",
        title: "Keep the result in context.",
        body: "An evidence pack brings together the test, rail and DPI results and their supporting records for the people authorised to review them. The supervisor keeps the decision.",
        tone: "soft",
        visual: { kind: "exhibit", key: "observationDeck" },
      },
      {
        eyebrow: "Questions",
        title: "What you get, and what stays with the supervisor",
        faq: [
          {
            question: "What data does a test use?",
            answer: "Synthetic data only: invented customers, accounts and organisations.",
          },
          {
            question: "What does a successful test prove?",
            answer:
              "It records behaviour in the sandbox. Any regulatory decision belongs to the relevant supervisor.",
          },
          {
            question: "How do the payment rails work here?",
            answer:
              "Namclear, IPN, NISS and SADC-RTGS run as simulations. Nothing connects to live operators or moves real money.",
          },
          {
            question: "Which scenarios are available?",
            answer:
              "The scenarios and interfaces implemented in the environment. Check the relevant service and its limits before relying on a result.",
          },
        ],
      },
    ],
    closing: { title: "Start with the question behind your product.", primary: apply },
  },

  how: {
    path: "/how-it-works",
    title: "How It Works",
    description: "Understand the journey from an idea and an application to testing and reviewable evidence.",
    eyebrow: "How it works",
    headline: "A clear path from question to evidence.",
    introduction:
      "Namibia already has regulatory sandbox process frameworks. Buffr Sandbox is the digital sandbox underneath: synthetic data, open banking, simulated rails and digital public infrastructure. Supervisors keep the regulatory sandbox. The journey below is the general shape from question to evidence.",
    primary: apply,
    boundary: simulationOnly,
    visual: { kind: "path", key: "journey" },
    sections: [
      {
        id: "eligibility",
        eyebrow: "The journey",
        title: "Five steps from idea to review",
        body: "Bring the process your supervisor already runs. The platform records the application and the evidence. Eligibility, track and outcome stay with the supervisor.",
        visual: { kind: "path", key: "journey" },
      },
      {
        eyebrow: "Underneath the steps",
        title: "A shared technical layer for three supervisors.",
        body: "Process stays per supervisor. Testing is shared once: the same synthetic data, rails and Observation Deck serve Bank of Namibia, NAMFISA and CRAN tenants without shared regulatory authority.",
        visual: { kind: "layers" },
        tone: "soft",
      },
      {
        eyebrow: "Questions",
        title: "Before you apply",
        tone: "soft",
        faq: [
          {
            question: "Who assigns a regulatory pathway?",
            answer: "The relevant supervisor. The platform never assigns a track from a score.",
          },
          {
            question: "What data do I use?",
            answer: "Synthetic data only in the current sandbox.",
          },
          {
            question: "How does this sit beside a supervisor's process?",
            answer:
              "As a technical layer for testing and evidence. The supervisor keeps its statutory process.",
          },
          {
            question: "What does evidence count as?",
            answer: "A record of what the test showed. It is not a licence or permission to operate.",
          },
        ],
      },
    ],
    closing: { title: "Know what you want to explore?", primary: apply },
  },

  workspaces: {
    path: "/sandbox/workspaces",
    title: "Workspaces",
    description: "Learn about the browser-based sandbox workspace, available tools and runtime boundaries.",
    eyebrow: "Workspaces",
    headline: "A workspace for the work behind the test.",
    introduction:
      "Open an available development environment, work with synthetic data and inspect the result. What you use depends on the workspace's runtime and provisioning status.",
    primary: apply,
    boundary: "Runtime availability varies. Synthetic data only.",
    visual: { kind: "exhibit", key: "workspaceModes" },
    sections: [
      {
        eyebrow: "The editor",
        title: "Work in your browser.",
        body: "When provisioning succeeds, the workspace provides a browser-based code-server environment. Use it to work on your test and interact with the sandbox services available to your organisation.",
        visual: { kind: "exhibit", key: "workspaceEditor" },
        callouts: ["A workspace is not ready until its provisioning and access checks succeed."],
      },
      {
        eyebrow: "The tools",
        title: "Know which tool you are using.",
        tone: "soft",
        rows: [
          {
            icon: "code",
            title: "Editor and workspace view",
            line: "A browser-based development environment. A view labelled VDI is the same editor, not a separate virtual desktop.",
          },
          {
            icon: "terminal",
            title: "Terminal",
            line: "Where the runtime provides one, a terminal sits beside the editor via ttyd. It is not a separate sandbox service.",
          },
          {
            icon: "doc",
            title: "Notebook",
            line: "A per-workspace JupyterLab container when notebook compute succeeds. When it does not, a fixed credit-risk pipeline stands in, and it is not Jupyter.",
            boundary: "A notebook runtime is not promised before it is provisioned.",
          },
          {
            icon: "check",
            title: "Evaluation and scorecard",
            line: "The fixed pipeline's quantitative results and a reviewer's human-entered scorecard are different things. They stay separate.",
          },
        ],
      },
      {
        eyebrow: "Availability and boundaries",
        title: "Built to test. Clear about its limits.",
        checks: [
          "Workspace access depends on successful provisioning.",
          "Use synthetic data only.",
          "Runtime and network controls depend on the deployed environment.",
          "Do not treat a workspace as a production environment.",
          "A test result is not a regulatory approval.",
        ],
      },
    ],
    closing: { title: "Start with the scenario you want to explore.", primary: apply },
  },

  innovators: {
    path: "/for/innovators",
    title: "For Innovators",
    description: "Explore how innovators test products with synthetic data and simulated systems.",
    eyebrow: "For innovators",
    headline: "Build with a better view of product behaviour.",
    introduction:
      "If you are building a financial product or service, Buffr Sandbox gives you a place to test it against synthetic data, open banking, simulated Namibian payment rails and digital public infrastructure before live customers and live infrastructure.",
    primary: apply,
    secondary: sandbox,
    boundary: simulationOnly,
    visual: { kind: "exhibit", key: "dataNotebook" },
    sections: [
      {
        eyebrow: "What you do",
        title: "Test the behaviour, not only the idea.",
        rows: [
          {
            icon: "check",
            title: "Try a normal path",
            line: "Consent, identity match, payment accepted and cleared under the simulated rail.",
          },
          {
            icon: "alert",
            title: "Try a difficult path",
            line: "Expired consent, a timeout, a register mismatch or a payment accepted without settlement.",
          },
          {
            icon: "eye",
            title: "Inspect the result",
            line: "Read the response beside the rail and DPI context the test used.",
          },
          {
            icon: "upload",
            title: "Prepare evidence",
            line: "Bring relevant results together for supervisor review.",
          },
        ],
      },
      {
        eyebrow: "Who is an innovator",
        title: "One innovator profile, different kinds of organisation.",
        body: "The sandbox uses one innovator participant category. An innovator is an individual, a startup, a registered company or another eligible organisation, subject to the available profile and application requirements. A profile's legal form is information about the organisation, not a separate user persona.",
        tone: "soft",
      },
      {
        eyebrow: "What to prepare",
        title: "Bring a specific question.",
        checks: [
          "What is the product or service?",
          "What do you want to learn from the test?",
          "Which rails or DPI services does the question touch: open banking, Namclear, IPN, identity, registers?",
          "What outcome helps you decide what to do next?",
          "What evidence or documents does the application request?",
        ],
        callouts: ["Requirements follow the applicable supervisor process."],
      },
      {
        id: "banks",
        eyebrow: "Banks, institutions and vendors",
        title: "Others work here too",
        tone: "soft",
        panels: [
          {
            id: "banks-panel",
            icon: "bank",
            title: "Banks and institutions",
            line: "Evaluate products against simulated interfaces and payment states.",
            link: sandbox,
          },
          {
            id: "vendors",
            icon: "store",
            title: "Vendors",
            line: "List products, run structural checks and support scorecards.",
            link: { label: "Vendor marketplace", href: "/sandbox#marketplace" },
          },
        ],
      },
      {
        eyebrow: "Questions",
        title: "Before you start",
        faq: [
          {
            question: "Do I need a live bank connection?",
            answer: "No. Reference open-banking services and simulated rails stand in for live operators.",
          },
          {
            question: "What data do I submit?",
            answer: "Synthetic data only.",
          },
          {
            question: "Who chooses a regulatory track?",
            answer: "The relevant supervisor. The platform never assigns one from a score.",
          },
        ],
      },
    ],
    closing: { title: "Put your question into a test.", primary: apply },
  },

  supervisors: {
    path: "/for/supervisors",
    title: "For Supervisors",
    description: "Explore a shared digital sandbox under each supervisor's own regulatory sandbox process.",
    eyebrow: "For supervisors",
    headline: "Digital sandbox. Your regulatory sandbox.",
    introduction:
      "Buffr Sandbox is the shared digital sandbox for Bank of Namibia, NAMFISA and CRAN tenants: synthetic data, simulated rails, digital public infrastructure and an Observation Deck. The regulatory sandbox is yours: admission, caps, testing conditions, exit and any licence stay with your process. MoUs between the supervisors are why cross-mandate sludge work is possible.",
    primary: journey,
    secondary: { label: "Explore RegLens", href: "/reglens" },
    boundary: "Simulation only. Evidence is not a licence.",
    visual: { kind: "exhibit", key: "supervisorDeck" },
    sections: [
      {
        id: "shared-layer",
        eyebrow: "Shared infrastructure",
        title: "Build the digital sandbox once.",
        body: "A product often touches payments, non-bank finance and communications at once. Shared digital sandbox infrastructure means one synthetic stack and one Observation Deck, not shared regulatory authority. Each supervisor already owns or plans a regulatory sandbox process. Bank of Namibia and NAMFISA have process frameworks. CRAN has published an ICT sandbox direction. Buffr supplies the digital half underneath those processes.",
        visual: { kind: "layers" },
      },
      {
        eyebrow: "Observation Deck",
        title: "Review the evidence relevant to your role.",
        body: "The Observation Deck presents authorised application information, rail and DPI evidence and review work in one place. A reviewer distinguishes an application state, a technical result and a regulatory decision. Tenant, role and session permissions bound every view.",
        tone: "soft",
        visual: { kind: "exhibit", key: "observationDeck" },
      },
      {
        eyebrow: "Decisions",
        title: "The platform records. You decide.",
        body: "A supervisor keeps its own decisions about applications, pathways, testing conditions and outcomes. Eligibility scores stay advisory. An evidence pack records what a test showed.",
        checks: [
          "Eligibility information is advisory.",
          "A score does not assign a track.",
          "An evidence pack is not a licence.",
        ],
      },
      {
        eyebrow: "Invitation",
        title: "Join the conversation on the national framework.",
        body: "The National Digital and Regulatory Sandbox Framework is written for discussion with the Bank of Namibia, NAMFISA, CRAN and the Ministry responsible for ICT, with NamRA advising where tax and customs sit on the agenda. Digital means the shared technical testing layer. Regulatory means each supervisor's own sandbox process. Buffr Sandbox is the reference implementation of the digital layer. Bring the regulatory process you already run, and the data shapes your officers need to see.",
        rows: [
          { icon: "bank", title: "MICT", line: "Ministry of Information and Communication Technology. Proposed custodian of the framework text. A custodian holds the text and decides no case." },
          { icon: "bank", title: "MoHSS", line: "Ministry of Health and Social Services. Named in the working-group list. Its contribution is still to be agreed." },
        ],
        tone: "soft",
        links: [{ label: "Why we are building this", href: "/about" }],
      },
    ],
    closing: {
      title: "Explore how the technical layer fits your process.",
      primary: { label: "How it works", href: "/how-it-works" },
      secondary: { label: "About the project", href: "/about" },
    },
  },

  reglens: {
    path: "/reglens",
    title: "Buffr RegLens",
    description: "Explore policy-overlap findings, cited sources and human review in Buffr RegLens.",
    eyebrow: "Buffr RegLens",
    headline: "Make regulatory and policy sludge easier to examine.",
    introduction:
      "Buffr RegLens is the Observation Deck's policy mode for regulatory and policy sludge: duplicated and conflicting requirements across instruments, pre-rulemaking checks and MoU topic reports. Every finding needs named human approval before publication.",
    primary: { label: "See the review process", href: "#review" },
    boundary: "Named approval before publication.",
    visual: { kind: "exhibit", key: "observationDeck" },
    sections: [
      {
        eyebrow: "The problem",
        title: "One product often meets more than one rulebook.",
        body: "A payments-adjacent product crosses Bank of Namibia, NAMFISA and sometimes CRAN instruments at once. MoUs between those supervisors make cross-mandate reading possible. RegLens helps officers see where requirements overlap or where a question deserves closer attention.",
        callouts: ["A possible issue is a starting point for review, not proof of non-compliance."],
      },
      {
        id: "review",
        eyebrow: "The process",
        title: "From a possible issue to a human decision.",
        visual: { kind: "path", key: "review" },
        tone: "soft",
      },
      {
        eyebrow: "Model option",
        title: "A model assists. A person decides.",
        body: "An optional local model detector using Ollama is available when configured. The deterministic baseline and the model-assisted path stay distinct. A model output is a proposal for review, never an authoritative legal interpretation. Hosted model providers are not wired.",
      },
      {
        eyebrow: "Source and finding",
        title: "Keep the source beside the question.",
        body: "A useful finding states what was identified, which material it cites, what remains uncertain and what the reviewer decided. A missing statement in public material is a question to investigate, not by itself a finding of non-compliance.",
        tone: "soft",
      },
    ],
    closing: { title: "Explore the role of review in the wider sandbox.", primary: supervisors },
  },

  apply: {
    path: "/apply",
    title: "Prepare to Apply",
    description: "Learn what to prepare before starting a Buffr Sandbox application.",
    eyebrow: "Prepare to apply",
    headline: "Start with what you want to learn.",
    introduction:
      "A useful application explains the product, the question behind the test and which parts of the stack it touches: synthetic data, open banking, payment rails or digital public infrastructure. Requirements follow the applicable supervisor process.",
    primary: { label: "Review how it works", href: "/how-it-works" },
    boundary: "Submission is not approval, admission or a licence.",
    visual: { kind: "path", key: "apply" },
    sections: [
      {
        eyebrow: "Before you begin",
        title: "Have these details ready.",
        rows: [
          {
            icon: "bank",
            title: "1. Your organisation",
            line: "The details needed to create or update your innovator profile.",
          },
          {
            icon: "code",
            title: "2. Your product",
            line: "A plain-language description of what you are building.",
          },
          {
            icon: "search",
            title: "3. Your test question",
            line: "What you want to find out and why it matters.",
          },
          {
            icon: "flask",
            title: "4. Your scenario",
            line: "Which synthetic data, rails or DPI services the question needs.",
          },
          {
            icon: "doc",
            title: "5. Your supporting information",
            line: "Any documents the applicable application checklist requests.",
          },
        ],
        callouts: ["An active innovator profile is required before a sandbox application is submitted."],
      },
      {
        eyebrow: "What happens next",
        title: "The platform records. The supervisor decides.",
        body: "Submission opens the process. Admission, pathway and outcome belong to the relevant supervisor. The sandbox holds the technical evidence once testing begins.",
        tone: "soft",
      },
    ],
  },

  about: {
    path: "/about",
    title: "About",
    description: "Why Buffr Sandbox exists, what it is for, and who it still needs to build it with.",
    eyebrow: "About Buffr Sandbox",
    headline: "Why Buffr Sandbox exists",
    introduction: "Notes from George Nekwaya, who builds Buffr Sandbox. B.Eng (NUST) | MBA : Data Analytics, Innovation & Strategy (Brandeis University) | Open Banking & Platforms in Finance (CFTE).",
    primary: apply,
    secondary: sandbox,
    boundary: "Sandbox simulations only. Evidence is not a licence.",
    sections: [
      {
        eyebrow: "A place to begin",
        title: "It started with a frustration.",
        paragraphs: [
          "I build products, and I had no way to test whether they worked, at my own pace, against anything behaving like the real system. Paper processes and meetings exist. A safe place to try a product under national payment, consent and failure conditions did not.",
          "During an internship in Tel Aviv I was asked to investigate commercial digital sandbox and related platforms, including NayaOne, a sandbox and synthetic data platform, and Pecan AI. Pecan AI is a predictive-analytics platform for banks and marketers: it scores and forecasts outcomes such as customer retention and campaign response so teams raise conversions and cut churn. The work led to broader independent research: global sandboxes, digital public infrastructure, payments, banking and security. The aim was not to copy a foreign product into Namibia. The aim was to ask what a national shared testing layer needs if Namibia wants to simulate the future of its own payment system.",
        ],
      },
      {
        eyebrow: "Three jobs",
        title: "Test. Observe. Learn.",
        tone: "soft",
        paragraphs: [
          "The first job is a virtual world where an innovator tests an application with synthetic data and simulated services, before it touches live customers or live infrastructure. The second is regulatory oversight, so supervisors see whether a product meets the requirements and standards they set. The third is to help regulators see where their rules overlap, so they benchmark to the highest standard.",
          "I call this the regulatory and policy sludge problem: the duplicated and conflicting requirements a firm works through, and the same overlaps supervisors face when they read across instruments. A named person reviews every finding. Nothing here is a licence.",
        ],
        rows: [
          {
            icon: "flask",
            title: "Test",
            line: "Innovators explore products with synthetic data and simulated services.",
          },
          {
            icon: "eye",
            title: "Observe",
            line: "Authorised reviewers see test information and evidence in context.",
          },
          {
            icon: "search",
            title: "Learn",
            line: "Teams examine regulatory and policy sludge across the rules a product meets.",
          },
        ],
      },
      {
        eyebrow: "Sandbox research",
        title: "Lessons from the sandboxes we studied.",
        paragraphs: [
          "The independent research covered commercial platforms and the five most-studied regulatory sandboxes: the UK Financial Conduct Authority, Singapore's Monetary Authority, Australia's ASIC, Abu Dhabi's ADGM RegLab and Hong Kong's Monetary Authority. NayaOne is the permanent digital sandbox behind the FCA model: synthetic datasets, air-gapped workspaces, an API marketplace and a supervisor oversight layer.",
          "What we took from them shapes Buffr Sandbox. From the FCA: start with synthetic data so firms test before they hold live customer data, then bind a case officer, a testing agreement and an exit into evidence. From MAS: publish reference interfaces firms call the same way they call a bank, and offer a faster path for lower-risk cases. From ASIC: keep hard caps and consumer duties in force even when licensing relief applies. From ADGM: open the door to firms beyond one city, and treat community, testing and licence as a ladder. From HKMA: treat the payment rail as a first-class test surface, and allow a bank-sponsored path where the licensed partner carries infrastructure.",
          "Namibia already has regulatory sandbox process frameworks at the Bank of Namibia and NAMFISA, and CRAN has published an ICT sandbox direction. Buffr Sandbox is the digital sandbox those processes need underneath: synthetic data, reference interfaces, simulated rails and a live supervisor view. It is not a substitute for a supervisor's regulatory sandbox.",
        ],
        visual: { kind: "path", key: "sandboxes" },
        rows: [
          {
            icon: "database",
            title: "Synthetic data first",
            line: "Break the chicken-and-egg problem: test without a live customer-data partnership.",
          },
          {
            icon: "code",
            title: "Reference interfaces",
            line: "Open-banking style services a product calls the same way it calls a bank.",
          },
          {
            icon: "clipboard",
            title: "Agreement, caps, exit",
            line: "A written testing agreement, customer or exposure limits, and an exit into evidence.",
          },
          {
            icon: "eye",
            title: "Supervisor view",
            line: "Case officers see evidence as the test runs, not only after a paper report.",
          },
        ],
      },
      {
        eyebrow: "Focus of each programme",
        title: "Crypto, lending, payments: not one shape.",
        tone: "soft",
        paragraphs: [
          "The five programmes cover different ground. A reading of the owner's research file and each regulator's published direction looks like this. Confirm details on the regulator's current pages. Fee figures, success rates and approval times stay out of this page on purpose.",
        ],
        rows: [
          {
            icon: "flask",
            title: "FCA (United Kingdom)",
            line: "Broad fintech: open banking, payments, retail lending, insurance, AI, RegTech and some DLT. Permanent synthetic Digital Sandbox. Crypto is secondary to the main themes.",
          },
          {
            icon: "flow",
            title: "MAS (Singapore)",
            line: "Fintech across payments, lending, insurance and wealth. Sandbox Express for lower-risk cases. APIX for bank and market interfaces. Crypto is not the headline.",
          },
          {
            icon: "shield",
            title: "ASIC (Australia)",
            line: "Licensing-relief testing under hard client and exposure caps. Consumer protection stays in force. Open banking and Consumer Data Right. Not a crypto sandbox.",
          },
          {
            icon: "key",
            title: "ADGM RegLab (Abu Dhabi)",
            line: "International entry, community-to-licence ladder, Islamic fintech, and a clear digital-assets and crypto focus.",
          },
          {
            icon: "bank",
            title: "HKMA (Hong Kong)",
            line: "Bank-sponsored pilots, real-time payment rails and cross-border tests with mainland China. CBDC experiments sit beside the sandbox.",
          },
        ],
        callouts: [
          "Buffr Sandbox takes structure from all five. It does not import a foreign success rate or approval clock as a Namibian promise.",
        ],
      },
      {
        eyebrow: "The world we simulate",
        title: "One connected stack.",
        paragraphs: [
          "Buffr Sandbox rehearses a national digital and payment stack as one system. Synthetic bank data feeds open-banking consent and payment initiation. Payments move on simulated rails and channel surfaces such as NAMQR and ATM. Identity, registers and electronic trust sit beside the rails so a product proves who someone is and whether a business stands, under the same test. Tax, customs and e-invoicing rehearse the revenue chain with NamRA as an advisory authority. Governed workspaces and a marketplace sit beside the stack. Supervisors watch from the Observation Deck. Policy analysis reads instruments for sludge. Evidence packs hold the result. Nothing connects to live operators, live registers or the real Root CA.",
        ],
        visual: { kind: "map" },
        callouts: [
          "Open banking sits on top of the rails. Digital public infrastructure sits beside them. Evidence ties the test to review.",
          "Grouped bands name the main surfaces. The next sections deepen DPI, payments and the instruments behind them.",
        ],
      },
      {
        eyebrow: "Digital public infrastructure",
        title: "Public services a product meets before money moves.",
        tone: "soft",
        paragraphs: [
          "Digital public infrastructure here means the shared public services a modern digital product depends on: proving identity, checking a person or a company against a register, exchanging data under consent, and signing with electronic trust. In Namibia those services sit under instruments such as the Electronic Transactions Act and CRAN's National Root CA architecture. The sandbox models them as simulations so an innovator rehearses the awkward cases without touching production systems.",
          "Identity verification returns match and failure states for synthetic persons. The population-register simulator returns MATCHED, NOT_FOUND, PENDING, STALE or DECEASED_FLAGGED. The company-registry simulator returns MATCH, NAME_MISMATCH, NOT_FOUND or NOT_IN_GOOD_STANDING against invented entities. Consent covers named scopes and credential classes. Electronic trust rehearses accreditation, certificate issuance and e-signature. The real CRAN hierarchy is live in the country. This sandbox stays deliberately off it.",
        ],
        visual: { kind: "path", key: "dpi" },
      },
      {
        eyebrow: "The payment system",
        title: "Actors, channels, clearing, settlement, oversight.",
        paragraphs: [
          "The payment model follows five layers. Actors hold status and permissions. Instruments and channels carry consent, QR, USSD and agent paths. Clearing distinguishes Namclear batch cut-offs from Instant Payments Namibia (IPN) as the always-on switch. Settlement runs on NISS for domestic finality and SADC-RTGS for regional legs. Oversight holds obligations, fee caps and incident clocks as data. Accepted is not settled. A settled row is never edited. A correction is a new reverse instruction.",
          "Open banking payment initiation and account information sit on top of those rails. Digital identity and consent feed the same journey: a product asks who someone is, obtains consent, starts a payment, and meets clearing and settlement states under supervision. NamRA appears as an advisory authority when a test touches tax, customs or trade verification, because bank payment data and customs declarations already meet in the real Trade Verification System. The sandbox rehearses the chain with synthetic data only.",
        ],
        visual: { kind: "path", key: "world" },
        rows: [
          {
            icon: "flow",
            title: "Namclear",
            line: "Batch clearing with Windhoek cut-offs. Late items land in the next cycle.",
          },
          {
            icon: "pulse",
            title: "IPN",
            line: "Always-on instant switch. Instant payments do not wait for a batch.",
          },
          {
            icon: "bank",
            title: "NISS and SADC-RTGS",
            line: "Domestic settlement and regional settlement. Final means irrevocable in the simulation.",
          },
          {
            icon: "eye",
            title: "Observation Deck",
            line: "Supervisors see rail evidence, caps and status without a platform verdict.",
          },
        ],
      },
      {
        eyebrow: "What grounds it",
        title: "Instruments and strategy, not inventing the rules.",
        tone: "soft",
        paragraphs: [
          "The simulation is grounded in Namibia's published instruments and strategy, held as configuration where the platform already models them. The Bank of Namibia FinTech Innovation Regulatory Framework (2026) and NAMFISA's sandbox guidance define process. CRAN's June 2026 market development note sets the ICT sandbox direction. The National Payment System Vision and Strategy 2030, Inclusive Payments, Shared Prosperity, sets the themes the rails serve: trust, digital enablement, inclusion and foresight.",
          "Payment behaviour is shaped on determinations and standards the Bank issues for efficiency, fees, EFT and related obligations, plus the national open banking and QR standards for consent, authentication and payload integrity. Electronic trust follows the Electronic Transactions Act structure and CRAN's published Root CA model. MoUs between the Bank of Namibia, NAMFISA and CRAN are the reason cross-supervisor sludge work is possible. The platform records supervisor decisions. It never makes them.",
        ],
        visual: { kind: "layers" },
        callouts: [
          "Grounding means published instruments and strategy as the source of behaviour. It does not mean a supervisor has adopted this platform.",
        ],
      },
      {
        eyebrow: "The framework",
        title: "A national framework, written down.",
        paragraphs: [
          "A National Digital and Regulatory Sandbox Framework for Namibia. Digital means the shared technical testing layer. Regulatory means each supervisor's own sandbox process. I wrote it for discussion with the Bank of Namibia, NAMFISA and CRAN, with NamRA advising on tax, customs and electronic invoicing, and with custody proposed for the Ministry responsible for ICT.",
          "It names no product and prescribes no technology. Buffr Sandbox is the reference implementation of the digital layer. It does not replace a supervisor's regulatory sandbox. The framework is a proposal. It does not grant permission to connect or to process real data.",
        ],
        visual: { kind: "flow", key: "rail" },
      },
      {
        eyebrow: "Who builds the simulation",
        title: "Invite the people who run the rails.",
        tone: "soft",
        paragraphs: [
          "Buffr Sandbox is the digital sandbox. Everything here runs on synthetic data, with demonstration accounts, so teams practise without live customer data. Today's boundary is synthetic. Authorised partner-test or live integrations remain a future path under separate agreements.",
          "The regulatory sandbox stays with each supervisor. Bank of Namibia, NAMFISA and CRAN keep their own process and decisions. Custodianship of the national framework text belongs with the Ministry responsible for ICT.",
          "Working groups from the Ministry of Home Affairs and Immigration, the Namibia Statistics Agency, banks, NamRA, the regulators, NamPost, NamClear and Instant Payments Namibia (IPN) contribute information, data shapes and the real processes they use, so the digital simulation gets closer to the real world.",
        ],
      },
      {
        eyebrow: "Jobs, skills, and scale",
        title: "Youth work at home, then more overseers abroad.",
        paragraphs: [
          "Namibia's youth unemployment rate stood at 44.4 percent in the 2023 census labour-force figures for ages 15 to 34, against a national rate of 36.9 percent (Namibia Statistics Agency). More than 60 percent of youth face labour under-utilisation once the potential labour force is counted with the unemployed (61.4 percent).",
          "The 9th National ICT Summit (12 to 16 October 2026, Ongwediva) ran under the theme Harnessing ICT for Inclusive Growth: Digital Pathways to Reduce Unemployment and Eradicate Poverty. The skills agenda put coding, software development, cybersecurity, data science and digital marketing in front of young people, alongside a youth hackathon and Project 1 000, a national initiative led by MICT to train and employ unemployed youth in the digital economy.",
          "The World Economic Forum Future of Jobs Report 2025 (January 2025) surveys over 1,000 employers across 55 economies and 22 industry clusters. Namibia is not among the named economies, so the figures below are global. On current trends for 2025 to 2030 the report projects creation of 170 million jobs and displacement of 92 million, a structural churn of 22 percent of today's formal jobs and a net gain of 78 million. Employers expect 39 percent of workers' core skills to change by 2030. Fastest-growing roles include Big Data specialists, FinTech engineers, AI and machine learning specialists, and software and applications developers. Fastest-declining roles include bank tellers, data entry clerks and postal service clerks. The top three fastest-growing skill areas are AI and big data, networks and cybersecurity, and technological literacy. Broadening digital access ranks as the most transformative trend overall. A national sandbox gives young Namibians structured work on those skills against simulated national systems, with synthetic data and clear review.",
          "Once the domestic layer is credible, the work points toward a regional or continental sandbox: more overseers from peer countries, shared rehearsal of cross-border payments, and policy comparison under each jurisdiction's own rules.",
        ],
      },
    ],
    closing: {
      title: "Start with a real question.",
      body: "If you are an innovator, prepare an application. If you run a process, a system or a rulebook a simulation needs to reflect, I want to hear how it works today, starting with your last real case.",
      primary: apply,
      secondary: sandbox,
    },
  },
};
