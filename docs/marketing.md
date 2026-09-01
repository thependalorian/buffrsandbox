# Buffr Sandbox marketing brief

Status: APPROVED and live in `apps/marketing` (user signed off 2026-08-28).
IA locked: nested `/sandbox/*` plus hub. Partners stays short. Depth lives under `/for/*`.
Home headline locked: Test financial innovation without production risk.

Sources we leaned on (patterns, not copy-paste):

| Source | Where | What we took |
|---|---|---|
| NayaOne crawl | `LifeCompass/crawl4AI-agent-v2/nayaone_full_crawl` (home, platform pages, regulators, FIs, vendors) | Audience split, pillar routes, problem-before-product, regulator-as-customer |
| TrueLayer docs | `crawl4AI-agent-v2/truelayer_docs/` (products intro, open banking, test payments, Console) | Product taxonomy, sandbox vs live, mock providers, consent roles |
| Buffr surfaces | `docs/sitemap.md`, `brand/tokens.css`, buffrsandbox.com hosts | Routes, tokens, production hosts |

## Platform canon (self-contained)

Buffr Sandbox is Namibia's shared digital sandbox stack: synthetic data, open banking (account information, payment initiation, confirmation of funds, confirmation of payee on unbundled gateway services), sandbox National Payment System infrastructure, channel playbooks, National Payment System 2030 ritual, regulatory economics monitor, NAMQR sandbox console (Bank of Namibia NAMQR integration path, not live national operator), distributed ledger / machine learning / tokenisation innovation consoles, governed workspaces, Observation Deck, marketplace, and Buffr RegLens (policy mode on the Deck).

**Engineering note for copy owners:** Product APIs are deliberately unbundled — do not describe "one open-banking microservice" in marketing; say reference AIS, PISP, and CoF on shared consent. Bank sample data and NAMQR debit legs travel over HTTP to bank-simulator-service; synthetic-data-service does not own `transactions`. Standing rule: `docs/service-boundaries.md`.

Three supervisors share the story with equal weight.

Bank of Namibia (BoN) covers payments, banking, FinTech Innovations, and PSD posture. BoN runs registry and waiver-style process. BoN does not run digital sandbox infrastructure.

NAMFISA covers NBFIs and a seven-stage guidance-note sandbox process (2024 microlending cohort). NAMFISA does not run digital sandbox infrastructure.

CRAN covers telecom, broadcast, postal, and spectrum under Communications Act 8 of 2009. An ICT-sector sandbox sits in ISBP 2026-2030 plans. CRAN does not run digital sandbox infrastructure yet. The Act has no "sandbox" section. Sandbox work for CRAN is policy under the Act mandate.

Default product assignment puts BoN and NAMFISA on typical applications. CRAN joins when postal, USSD, ICT, or MoU-sludge rails apply (seed `0021`, REGULATOR orgs `0022`). MoUs: BoN and CRAN on 6 Dec 2024. NAMFISA and CRAN on 27 Nov 2023.

Build now. Do not wait for any supervisor to commission a stack or finish ICT policy. Exit evidence never auto-licences. Buffr RegLens (HITL plus citations) differentiates the Deck for supervisors. Workspace `../reglens` is port-source only, not a sibling product.

Marketing non-goals: never imply Buffr issues licences. Never claim the Bank of Namibia, NAMFISA, or Communications Regulatory Authority of Namibia already operate digital sandbox infrastructure. Never demote the Communications Regulatory Authority to a footnote. Never rebrand NamPost as Buffr. No emoji in UI copy. No abbreviations in customer-facing pages except standard proper names (NAMQR, Namclear). Apply humanizer voice (`.claude/skills/humanizer/SKILL.md`). Keep the logo alone (no extra `< sandbox >` tagline).

Supervisor naming rule: always name Bank of Namibia (BoN), NAMFISA, and CRAN in the shared-infra story. Product defaults for assignment stay an assignment detail. They do not excuse leaving CRAN off Home, Partners, Eligibility, How it works, or `/for/regulators`.

## 1. What is live today

Shipped against this brief on 2026-08-28: Home below the fold, How it works, Eligibility, Partners, nested `/sandbox/*`, full `/for/*` (including `/for/regulators`), `/open-banking`, Resources without localhost, Apply / News / Success empty states, Audiences in nav, supervisors line in the footer. Refero-inspired token and layout polish landed next (pill CTAs, 12px controls, 16px panels, product shell first). Copy contracts in section 6 still bind the pages.

**Photography (2026-09-01):** Home hero and `/sandbox` now carry a real screenshot of the product console (`apps/marketing/public/screenshots/console-home.jpg`, sourced from a live capture of `apps/web`'s persona home screen, not a mockup or stock asset). Hero uses it as a faded atmosphere layer (`.hero-visual` in `globals.css`, replacing the old empty-panel `::after` decoration); `/sandbox` uses it full-frame in the new "Inside the console" section. Remaining gap: no screenshot yet of the Observation Deck (current seed data renders an empty state, not marketing-usable) or the Buffr HQ spatial venue (its backend services — `hackathon-event-service`, `hackathon-team-service`, `hackathon-submission-service`, `hackathon-judging-service`, `venue-websocket-service`, `gateway` — are not running locally and a full `docker compose up` build failed on an unrelated service, `niss-service`, before reaching them). Capture those two once the backend stack is up and seeded with representative demo data.

## 2. Positioning

One line: Buffr Sandbox is Namibia's shared digital sandbox infrastructure (synthetic data, reference open banking, governed workspaces, Observation Deck) so banks, fintechs, and BoN, NAMFISA, and CRAN prove and supervise technical behaviour without production risk, and without each supervisor building a full stack alone.

### Three supervisors

| Supervisor | Mandate (marketing face) | What they have today | How they show up on Buffr |
|---|---|---|---|
| BoN | Payments, banking, FinTech Innovations / open-banking posture | Registry / waiver-style process (FinTech Innovations Framework 2021/22, admitted-firms). No digital sandbox infrastructure. | Default `application_regulators` peer |
| NAMFISA | NBFIs (example: microlending cohorts) | Seven-stage guidance-note sandbox process (2024 microlending cohort). No digital sandbox infrastructure. | Default `application_regulators` peer |
| CRAN | Telecom, broadcast, postal, spectrum (Act 8 of 2009). ICT-sector sandbox planned under ISBP 2026-2030 | Policy and strategy for an ICT sandbox (governance, security, eligibility, exit still open before their pilot). Plans to learn from NAMFISA non-bank work. No digital sandbox infrastructure yet. | First-class `REGULATOR` tenant and marketing audience now. Seed `application_regulators` when postal / USSD / ICT / channel rails apply. Same Deck, caps, audit, exit evidence. Buffr does not wait for ICT policy to ship CRAN support. |

The BoN and CRAN MoU (6 Dec 2024) covers mobile money, USSD, open banking/finance, and ETA 2019. Treat the MoU as proof mandates already overlap. Use it to argue for shared infrastructure. Do not fold CRAN into BoN's story.

Default dual approval (BoN + NAMFISA) stays a seed detail for typical apps. CRAN is not deferred, gated, or "Phase later." Ship infrastructure and marketing for all three from the start. CRAN's ICT policy clock changes CRAN's process. It does not gate Buffr's roadmap.

### Thesis pages must carry in full

Put these facts on Partners, How it works, and `/for/regulators` in the page body. Do not send readers to internal docs for the thesis.

- None of BoN, NAMFISA, or CRAN runs technical digital sandbox infrastructure today (synthetic data platform, live Observation Deck, mock ASPSP / open-banking reference stack, governed Test-in-Sandbox workspaces).
- What exists is regulatory process: NAMFISA seven-stage guidance note, BoN FinTech Innovations / admitted-firms, CRAN planned ICT sandbox policy under ISBP 2026-2030 and the Communications Act mandate.
- Mandates overlap: BoN and CRAN MoU (Dec 2024) on mobile money, USSD, open banking/finance, ETA 2019. NAMFISA and CRAN MoU (Nov 2023) on digital fintech, SIM, cyber, ETA. NAMFISA and BoN on payments/NBFI. NamPost postal (Chapter VII) plus banking / NPS licence. Three separate digital sandboxes would burn money and time.
- Buffr is the shared technical layer. Each of BoN, NAMFISA, and CRAN keeps independent decisions. Exit evidence is never an automatic licence (banking, NBFI, postal, telecom, or spectrum).
- Pattern peers elsewhere: FCA/NayaOne, MAS/APIX, ADGM Digital Lab, DIFC/DFSA tokenisation, ASIC ERS (process plus platform). Namibia has (or designs) process across three supervisors. Buffr is the platform half, built once, on Buffr's schedule.

### What Buffr is not

- A rebrand of live `nampost_platform`
- A forms portal replacing NAMFISA's seven-stage casework, BoN's FinTech Innovations assessment, or CRAN licensing / future ICT sandbox process
- A licence factory
- Production PII
- A claim CRAN's ICT sandbox is already live technical infrastructure
- A programme waiting for BoN, NAMFISA, or CRAN to commission digital infrastructure before Buffr ships

## 3. Inspiration map

### NayaOne (IA and narrative)

Borrow:

1. Vendor Evaluation Infrastructure idea: enterprises evaluate tech and lack infrastructure for it. Buffr version: banks, fintechs, and supervisors evaluate innovation. Namibia lacks shared digital sandbox infrastructure.
2. Platform pillars as first-class routes (Digital Sandbox, Marketplace, Synthetic Data, Hackathons). Buffr maps those plus Observation Deck.
3. Audience pages for banks, regulators, vendors, plus fintechs/TPPs for Buffr.
4. NayaOne's find-test-validate-select funnel maps to Buffr Find to Evaluate to Governed testing to Scale.
5. Problem blocks before product: slow data access, slow vendor eval, no safe experiment space, demos unequal to real environments.
6. Regulator page definition of a digital sandbox (controlled evaluation, synthetic data, oversight). Rewrite for BoN, NAMFISA, and CRAN. Include ICT / postal / channel cases for CRAN next to payments/NBFI.

Do not copy UK/FCA claims, customer logos, "selected by FCA" as Buffr's story, AI-sandbox / digital-assets as default homepage marketing before they are real product surfaces, or exact headlines and VEI trademark phrasing.

### TrueLayer (developer and open banking clarity)

Borrow:

1. Product taxonomy: what each surface is for (Payments / Data / Console analogue maps to Buffr PISP / AIS / CoF unbundled reference stack, Synthetic Data API, App Console, Observation Deck).
2. Sandbox vs live as a hard boundary. Buffr: synthetic / workspace vs production banking rails. Never blur them.
3. Mock providers and test outcomes. Marketing should promise Namibian institution packs and fault-injection personas already in the PRD (timeout, consent-expired, rate-limit, and similar).
4. Roles glossary: PSU / ASPSP / AISP / PISP. Resources needs a short open-banking roles explainer for Namibia participants.
5. Quickstart path: Apply or invite, workspace, call AIS against synthetic, Deck sees caps.
6. Consent as first-class: CoF/AIS OAuth2 + PKCE on How it works and Resources.

Do not copy EU/UK licensing claims, TrueLayer Console UI, or merchant-account product story as Buffr's core pitch. Buffr's core is sandbox, supervision, and marketplace, not production PIS.

## 4. Audiences and primary CTAs

| Audience | Primary job | Primary CTA | Secondary CTA |
|---|---|---|---|
| Host bank (innovation / procurement) | Run vendor PoCs without touching core | Talk to Buffr / Request bank pack | Open marketplace |
| Fintech / TPP | Prove AIS/CoF behaviour on Namibian synthetic rails | Apply to sandbox | Read eligibility |
| Regulator, BoN | Supervise payments / banking FinTech tests, caps, exit evidence | Request Observation Deck demo | Read `/for/regulators` (BoN section) |
| Regulator, NAMFISA | Supervise NBFI cohorts, seven-stage process on shared tech | Request Observation Deck demo | Read `/for/regulators` (NAMFISA section) |
| Regulator, CRAN | Supervise postal / USSD / ICT / channel cases on shared infra now. Their ICT sandbox policy matures onto the same platform. | Request Observation Deck demo / shared-infra partnership | Read `/for/regulators` (CRAN section) and Partners |
| Vendor | List APIs, get Test-in-Sandbox invites | List on marketplace | Join as vendor |
| Developer (cross-cutting) | Integrate against mock ASPSP and data API | docs.buffrsandbox.com | Open app console |

## 5. Information architecture (locked)

Keep:

```text
/                 Home
/eligibility      Eligibility and tracks
/how-it-works     End-to-end journey
/sandbox          Platform hub
/partners         Ecosystem summary
/resources        Docs, glossary, regulator links
/apply            Bridge to app.buffrsandbox.com/apply
/news             Programme / release feed
/success-stories  Empty until regulator-cleared narratives
```

Depth (live):

```text
/for/banks
/for/fintechs
/for/regulators
/for/vendors
/sandbox/digital
/sandbox/data
/sandbox/marketplace
/sandbox/observation
/hackathons        Buffr HQ — top-level, own navbar entry, not nested under /sandbox
/open-banking
```

IA call A (locked): nested `/sandbox/*` plus hub, except Buffr HQ (`/hackathons`),
which is a separate platform and lives at the top level with its own navbar link.
There is no `/sandbox/hackathons` route — deleted, not redirected.
IA call B (locked): `/partners` = logos and short roles. `/for/*` = full narratives.

## 6. Page contracts and design

Design system: `brand/tokens.css` (buffr blue `#1e6fff`, DM Sans, IBM Plex Mono, rounded and pill). Brand-first heroes. No card soup in the first viewport. No emoji. Logo already carries the tagline.

**Marketing app implementation (2026-08-28):** `apps/marketing/components/marketing/visuals.tsx` — journey flow, process/platform split, supervisor map, API stack schematic, workspace isolation diagram. Copy follows humanizer skill (direct address, no PRD blurbs). Pages use split sections (text + schematic), not spec dumps.

### Refero uplift (design reference only)

Local crawl: `LifeCompass/crawl4AI-agent-v2/refero_sitemap_crawl/`. Take dashboard clarity, hierarchy, semantic charts, and soft rounded shells. Keep Buffr blue. Product console first, then marketing.

| Pattern | Buffr token / UI |
|---|---|
| Soft surface layering | `--buffr-sidebar`, `--buffr-surface-muted`, `--buffr-overlay` |
| KPI / chart series | `--buffr-chart-1` to `4` for real charts later. KPI cards stay plain (no coloured top strips) |
| Info / code / overlay | `--buffr-info` / `--buffr-info-soft`, `--buffr-code-bg` / `--buffr-code-fg`, `--buffr-overlay` (modals) |
| Rounded panels | `--buffr-radius-panel` (16px), `--buffr-shadow-sm` / `--buffr-shadow-md`, `--buffr-panel-pad` |
| Controls | `--buffr-radius` (12px) on inputs and selects |
| Pill CTAs / nav / badges | `--buffr-radius-pill` (9999px) |
| Motion | `--buffr-ease` on hover and tab transitions |

Do not ship Refero or third-party screenshot assets into marketing `public/`. Use the crawl as a local design reference only.

### 6.1 Home `/`

First viewport: brand logo, one headline, one support sentence, one CTA group, one dominant visual plane (Deck / workspace atmosphere). No abstract purple gradient.

Headline locked: Test financial innovation without production risk.

Support (keep product meaning): Host banks invite fintechs into isolated workspaces on Namibian synthetic data and a reference open-banking stack. Supervisors observe from the Deck. BoN, NAMFISA, and CRAN have process. They do not have digital sandbox stacks. Buffr is the shared technical layer where mandates overlap.

Below the fold, in order:

1. Problem: process without platform. Validation blocked by data, access, and core risk.
2. Platform stack: links to `/sandbox/*` for Workspaces, Synthetic data, Marketplace, Observation Deck (Hackathons if space).
3. Journey: Find to Evaluate to Governed testing to Scale (link How it works).
4. Audiences: four paths to `/for/*`.
5. Shared infrastructure: name BoN, NAMFISA, and CRAN. Short block plus link to `/for/regulators` with full thesis (Act, MoU, planned ICT sandbox).
6. Trust / non-goals: no production PII, no auto-licence, multi-supervisor independence.
7. Final CTA: Apply / Talk to us.

### 6.2 How it works `/how-it-works`

Keep the shared-infra section in full. Do not replace the pillars.

1. Why shared infrastructure: include BoN and CRAN MoU (mobile money, USSD, open banking/finance), NAMFISA plus BoN, and NamPost postal plus banking (CRAN Chapter VII). Separate digital stacks for each of the three waste money.
2. Find: marketplace / OpenAPI.
3. Evaluate: workspace provision, synthetic Namibian products, AIS/CoF OAuth2+PKCE.
4. Governed testing: BoN and NAMFISA as default dual supervisors. CRAN joins when postal / USSD / ICT / channel rails apply. Same Observation Deck, same cap/breach/audit model. Caps, breach alerts, append-only audit.
5. Scale: scorecards, exit certificate, onward paths (pilot / statutory / wind-down / reject). Never auto-issues BoN, NAMFISA, or CRAN licences.
6. What Buffr does not decide: track assignment belongs to each assigned regulator (link Eligibility).

### 6.3 Eligibility `/eligibility`

Strong disclaimer stays: Buffr captures and enforces the regulator-assigned track. Never silent reclassification via an internal risk scorer.

Also cover:

- Who participates (fintech, bank, regulator as BoN / NAMFISA / CRAN, vendor)
- Notification vs Full (caps, Testing Agreement, SLA, reporting)
- Advisory eligibility snapshot vs admission decision
- Pointers to external process (Buffr does not invent criteria):
  - NAMFISA: seven-stage guidance note / eligibility rubric
  - BoN: FinTech Innovations Framework / admitted-firms posture
  - CRAN: Communications Act 8 of 2009 mandate, planned ICT sandbox policy (ISBP 2026-2030). When CRAN sits on an application (postal / USSD / ICT), review stays independent like any other `application_regulators` row
- CTA: Start application

### 6.4 Sandbox hub and deep pages

Hub `/sandbox`: long-scroll sections for Digital Sandbox, Synthetic data, Marketplace, Observation Deck, Hackathons, Open banking, NAMQR, and innovation sandboxes (distributed ledger, machine learning, tokenisation). Intro names the Bank of Namibia, NAMFISA, and Communications Regulatory Authority of Namibia as Observation Deck audiences. **NAMQR** (`/namqr`: payload, trust check, orchestrated debit). Innovation consoles live on the app. Do not pitch NAMQR as the live Bank of Namibia national quick response scheme. Never use phase-number roadmap labels or teaser-flag language. **Voice:** apply humanizer skill (plain, direct, varied sentence length). **No abbreviations** in customer-facing strings except standard proper names (NAMQR, Namclear).

`/sandbox/digital`: secure workspaces, isolation, Test in Sandbox, no production touch.

`/sandbox/data`: high-fidelity synthetic Namibian bank products (PRD categories), no real PII, scenario personas, fault-injection accounts, link `data.buffrsandbox.com`.

`/sandbox/marketplace`: find vendors, Test in Sandbox, scorecards, standardised OpenAPI listing.

`/sandbox/observation`: live KPIs, caps, breach alerts, multi-regulator rows for BoN, NAMFISA, and CRAN when assigned, exit packs. Never a licence grant. Buffr RegLens policy mode (HITL sludge / pre-rulemaking / MoU reports) is the supervisor differentiator in the same Deck shell. Do not claim full agent UI until marketing approves.

`/hackathons`: programme framing tied to `docs/hackathon-service-design.md`. This is **Buffr HQ** — a separate hackathon platform with its own navbar entry, not nested under `/sandbox`, not a Buffr Sandbox feature, and not described as running on Sandbox infrastructure. Copy must convey: a full spatial venue experience where each hosting organisation (host bank, fintech, vendor, or independent organiser) sets its own theme, dates, judging criteria, and prizes. Venue: a tiled virtual space (Independence Avenue lobby, Etosha Pan common area, Dune 45 stage, Brandberg judges' chamber, Welwitschia mentor office, Trans-Kalahari sponsor booths, private team rooms) with proximity-based video/voice and gamification badges for completing the host's own challenge objectives. Judging: multi-round with a conflict-of-interest guard, scored against the host's own published criteria. Prizes and theme are entirely host-decided — do not present any fixed example (dollar amount, theme, regulator observation) as platform policy. Do not imply Buffr Sandbox provides the venue, data, or reference bank underneath Buffr HQ, and do not link to `/for/regulators` from this page. No emoji. No phase-number labels.

### 6.5 For regulators `/for/regulators` (critical)

This page carries the full shared-infra thesis for all three supervisors. No shortened paraphrase. No BoN/NAMFISA-only page with CRAN as a footnote.

1. H1: Digital sandbox infrastructure for BoN, NAMFISA, and CRAN.
2. Definition: process vs platform. None of the three has digital sandbox infrastructure today.
3. BoN: FinTech Innovations Framework, admitted-firms, payments / open-banking posture, what Buffr adds (Deck, caps, synthetic/OB evidence). Full PRD context.
4. NAMFISA: seven-stage guidance note, microlending cohort facts, Testing and Monitoring as real-customer pilot vs Buffr's synthetic technical layer. Full PRD context.
5. CRAN: Communications Act 8 of 2009 (telecom, broadcast, postal, spectrum). Act has no "sandbox" section. ICT regulatory sandbox planned (ISBP 2026-2030). Framework (governance, security, eligibility, exit) still open before their pilot. Plans to learn from NAMFISA. Postal Chapter VII relevance to NamPost. CRAN as `application_regulators` when rails require it (seed `0021`, BoN and CRAN MoU 6 Dec 2024 on mobile money, SIM, USSD, OB/OF, ETA, NAMFISA and CRAN MoU 27 Nov 2023 on digital fintech, SIM, cyber, ETA). Do not compress this on `/for/regulators`. "Planned" describes CRAN's policy clock, not Buffr's. Ship CRAN-capable Deck/tenant UX and marketing in the same phases as BoN/NAMFISA. Do not stage CRAN behind "wait for ICT sandbox launch."
6. Why shared: overlap (payments+NBFI, BoN and CRAN MoU on mobile money / USSD / open banking/finance / ETA 2019, postal+banking). Cost of three parallel digital builds. Buffr builds once, now.
7. What Buffr provides: one platform, many `REGULATOR` tenants, Deck, caps, audit, exit evidence usable by BoN, NAMFISA, and CRAN from day one.
8. What Buffr never does: issue or imply any licence, silently assign tracks, merge supervisors into one decision-maker, wait for any supervisor's digital programme before shipping.
9. CTA: Deck demo / shared-infrastructure partnership (Innovation Hub and CRAN). Partnership invitation, not "come back when ICT sandbox is live."

### 6.6 For banks `/for/banks`

Procurement-before-proof, engineering-led temp envs, data constraints, late vendor failure. Buffr outcomes: faster PoCs, zero production risk, evidence for risk/security, reusable institution packs (FNB, Standard, Windhoek, Nedbank, NamPost). NamPost PoCs often surface CRAN postal oversight next to banking supervisors. Shared Deck, not a second sandbox product.

### 6.7 For fintechs `/for/fintechs`

Integrate once against reference AIS/CoF and Namibian mock ASPSPs. Consent. Sandbox limits. Path into bank PoCs and supervisory visibility under BoN / NAMFISA / CRAN as assigned. USSD / mobile-channel / open-banking products should mention BoN and CRAN MoU coordination without claiming either already runs Buffr-class tech infra.

### 6.8 For vendors `/for/vendors`

Invite vs ecosystem listing. Test-in-Sandbox. Scorecards as procurement evidence.

### 6.9 Partners `/partners`

Summary of institution packs plus three supervisor blocks with equal structural weight:

- BoN: payments / open banking posture, FinTech Innovations framework (not a technical digital sandbox)
- NAMFISA: NBFI seven-stage guidance-note sandbox process
- CRAN: Communications Act 8 of 2009 (telecom, broadcast, postal, spectrum), optional supervisor when postal / USSD / ICT rails apply, ICT regulatory sandbox announced under 2026-2030 strategy (framework in development, not live technical infrastructure), BoN and CRAN MoU (Dec 2024)

Link `/for/regulators` for the full thesis. Link other `/for/*` pages.

### 6.10 Open banking `/open-banking`

Glossary for engineers (gateway paths in parentheses): payment service user, account provider, account information, payment initiation, confirmation of funds, confirmation of payee, consent with OAuth and proof key for code exchange, sandbox mock institutions, synthetic versus live. National Payment System infrastructure stand-ins (Namclear, NISS, instant payments). Card and electronic money exist as sandbox rails on the National Payment System console. Do not claim live national card or electronic money operators. NAMQR (Bank of Namibia NAMQR Code Standards) is a **shipped sandbox console** (`/namqr`) with structure and checksum trust checks, optional signed payload, and orchestrated bank debit; it is **not** the live Bank of Namibia national operator. Customer-facing pages spell out terms; no abbreviations except NAMQR and institution brand names. Apply humanizer voice. Sandbox never grants a payment service provider licence. Marketing does not claim a live national open banking mandate or that supervisors host the reference stack (Buffr hosts it). Bridge to Resources / docs.

### 6.11 Resources `/resources`

No localhost health on production marketing. Sections: Product docs, API hosts (`api`, `ais`, `data`), Eligibility, Open banking glossary, regulator public links with equal listing:

- Bank of Namibia
- NAMFISA
- CRAN (`cran.na`)
- Namibia Economist, CRAN Market Development commentary on regulatory sandboxes
- Self-contained supervisor facts from Platform canon above (no need to point marketing pages at internal docs for the thesis)

### 6.12 Apply / News / Success stories

Apply: marketing bridge explaining what happens after submit, then deep-link `app.buffrsandbox.com/apply` (focus card / modal pattern on the marketing page).
News: programme updates only. No fake filler.
Success stories: empty state until regulator-cleared. Do not invent logos or quotes.

## 7. Navigation and chrome

Primary nav (desktop): How it works (Journey overview / Eligibility), The Sandbox, Audiences (Banks / Fintechs / Regulators / Vendors / Partners), Resources (Docs / Open banking / News / Success stories), Apply (primary).

Footer: Product links, Audience links, Supervisors line ("Built for BoN, NAMFISA, and CRAN process, shared digital infrastructure, independent decisions"), Hosts (`buffrsandbox.com`, `app.`, `api.`, `ais.`, `data.`, `docs.`), Legal placeholders, short non-licence line (no banking / NBFI / postal / telecom licence on exit).

Mobile: hamburger. Apply sticky or in drawer.

## 8. Visual and motion

Tokens from `brand/tokens.css`. Avoid purple-gradient and cream-serif AI defaults. Hero: full-bleed product atmosphere (Deck UI, workspace, or data texture), not an inset card collage. Motion: two or three intentional moves (hero rise, section reveal, CTA hover). Tables and long regulator copy stay editorial width, not dashboard cards. Touch targets at least 44px. Buttons, badges, and nav active states use pill radius. Panels and modals use 16px rounding. Inputs use 12px.

## 9. Messaging do / don't

| Do | Don't |
|---|---|
| Process vs platform for BoN, NAMFISA, and CRAN | "We are the regulator" / name only BoN and NAMFISA in positioning |
| Shared infra for overlapping mandates (include BoN and CRAN MoU) | "Replace NAMFISA's seven stages" / "replace BoN's framework" / "replace CRAN licensing or ICT sandbox policy" |
| Exit with evidence usable by all assigned supervisors | "Licence on exit" (banking, NBFI, postal, telecom, or spectrum) |
| Synthetic Namibian bank products | "Real customer data" |
| CRAN as first-class shared-infra partner now, assign on apps when rails require it | Treat CRAN as an afterthought, wait for ICT sandbox policy, claim CRAN ICT sandbox is already live tech infra |
| Build platform on Buffr's roadmap for all three supervisors | "We'll add CRAN when their sandbox launches" / "blocked on BoN or NAMFISA digital programmes" |
| Mock ASPSP / AIS reference, MoU as coordination bridge | Claim production open banking already live nationwide, or claim MoU equals an existing digital sandbox |

## 10. Implementation phases

| Phase | Scope | Status |
|---|---|---|
| M0 | Approve this doc (IA A/B + headline) | Done 2026-08-28 |
| M1 | Home rewrite, nav/footer, How it works / Eligibility / Partners expansion | Done |
| M2 | `/sandbox` hub + deep pages + `/open-banking` | Done |
| M3 | `/for/*` audience pages with equal BoN / NAMFISA / CRAN on `/for/regulators` | Done |
| M4 | Apply bridge, News / Success empty states, docs host links | Done |
| M5 | Visual polish / motion / responsive QA (tokens, Refero-inspired shell, pill CTAs, rounded panels) | Done / iterate |

## 11. Living checklist

When you change scope or copy, update this brief in the same change.

1. Keep headline 1 unless you deliberately rewrite Home.
2. Keep nested `/sandbox/*` and `/for/*` depth.
3. Keep verbatim must-keep lines only when you mark them as must-keep in chat.
4. Innovation sandbox copy owners: **NAMQR** (`/namqr`) — NAMQR sandbox integration path with signed payload option; not live Bank of Namibia operator. **Distributed ledger** (`/dlt`). **Machine learning** (`/ml`). **Tokenisation** (`/tokenisation`). **Global Financial Innovation Network share records** on regulator-workflow-service. All are sandbox stand-ins. Ban phase-number labels and teaser-flag language. Spell out terms in customer copy; apply humanizer skill.
5. When unbundle, National Payment System sandbox rails, or economics copy changes, update this brief in the same change.
6. Humanizer punctuation pass (2026-09-01): all em dashes and semicolons removed from marketing page copy (Eligibility, Open banking, Partners, Buffr HQ, `/sandbox`), replaced with periods, commas, or parentheses per `.claude/skills/humanizer/SKILL.md`. No facts, headline, or IA changed. Keep new glossary-style copy ("Term. Definition.") to this pattern rather than reintroducing em dashes.
7. Gamification stays scoped to Buffr HQ (`gamification` schema, `0056_gamification_engine.sql`). Extending badges/points/leaderboards to the core sandbox product (workspaces, marketplace, Apply, Observation Deck) is a new schema surface and is out of scope for an executing model to design per the workspace `CLAUDE.md` §2 standing rule ("Core schema... designed by a human or Fable — never by the executing model"). Needs a human-scoped design pass before any build work starts.

## 12. Traceability

| Brief section | Canon |
|---|---|
| Positioning / thesis (BoN + NAMFISA + CRAN) | This brief Platform canon + section 2. Extended sludge tables in `docs/regulator-model.md` |
| Routes today | `docs/sitemap.md`, `apps/marketing/app/**` |
| NayaOne patterns | Crawl pages listed in section 3 |
| TrueLayer patterns | `truelayer_docs/markdown/docs_introduction-to-truelayer-products.md`, `docs_what-is-open-banking.md`, `docs_test-payments-in-sandbox.md` |
| Brand | `brand/tokens.css`, `brand/logo-buffr-sandbox.png` |
| Refero design reference | `LifeCompass/crawl4AI-agent-v2/refero_sitemap_crawl/` |
