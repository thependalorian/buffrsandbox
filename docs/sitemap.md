# Sitemap → buffrsandbox.com

## Platform canon (self-contained)

Buffr Sandbox markets and operates **shared digital sandbox infrastructure** for banks,
fintechs, and **BoN, NAMFISA, and CRAN**, plus **Buffr RegLens** on the Observation Deck.
None of those supervisors runs a technical digital sandbox today — process only. Buffr
ships **now**. Default dual = BoN + NAMFISA; CRAN on postal / USSD / ICT / MoU-sludge
rails. Exit = evidence, never a licence. Marketing contract: `docs/marketing.md`
(approved for implementation).

**Unbundle / decouple:** Product deep-links map to unbundled APIs (`/ob`, `/ais`, `/cof`,
`/cop`, `/pis`, `/namclear`, `/niss`, `/ips`, `/card`, `/emoney`, `/channel`, `/nps-roadmap`,
`/economics`, `/namqr`, hackathon four prefixes). Standing rule: `docs/service-boundaries.md`.

## Marketing (`apps/marketing`, local `:3101`)

```text
/                      Home — brand-first hero + below-fold thesis
/how-it-works          Journey (nav parent) → Eligibility under menu
/eligibility           Tracks + BoN / NAMFISA / CRAN process pointers
/success-stories       Empty until regulator-cleared (under Resources menu)
/apply                 Bridge to app apply
/sandbox               Hub — long-scroll sections + deep links
/sandbox/digital
/sandbox/data
/sandbox/marketplace
/sandbox/observation   Deck + Buffr RegLens
/hackathons            Buffr HQ marketing teaser only — static content, no
                        sub-routes, links out to the real product at
                        apps/web's /hackathons (see below). Corrected
                        2026-09-01: this used to list a fictional
                        /hackathons/events/:id/... sub-route shape that was
                        never real anywhere, in either app.
/open-banking          Roles (AIS / PISP / CoF) + consent + MoU note (Resources menu)
/for/banks             Audiences menu
/for/fintechs
/for/regulators
/for/vendors
/partners              Audiences menu (summary)
/resources             Docs + supervisor links (nav parent)
/news                  Under Resources menu
```

Primary marketing nav: How it works · The Sandbox · Audiences · Resources · Apply.

## Product app (`apps/web`, local `:3100`)

```text
/                 Persona home + gateway health
/apply            Create sandbox application
/lifecycle        List / transition / regulators / rails / eligibility / agreement / activity / exit
/tpp              OB consent → AIS / CoF / CoP / PISP (unbundled /ob /ais /cof /cop /pis)
/nps              NPS FMI console (Namclear / IPS / NISS / SADC + card / emoney / channel / economics health)
/namqr            NAMQR: payload (optional Annex I sign) → trust-check → orchestrate
/dlt              DLT Besu-stand-in chain: session → append block → inspect chain
/ml               AI/ML notebook stand-in: session → run → history
/tokenisation     Tokenisation sandbox: asset → activate → mint
/economics        PSD-10 fee-cap monitor (standards, alerts, demos)
/nps-roadmap      NPS 2030 quarterly ritual reviews
/data             Synthetic catalog + bank sample transactions
/marketplace      Listings + scorecards + challenges + Test in Sandbox
/workspaces       List / provision / READY / SUSPEND / DESTROY
/observation      Deck + Buffr RegLens HITL + directives / meetings + deck/nps fan-out
/hackathons                                Buffr HQ Events Index (real product,
                                           corrected 2026-09-01 — see
                                           docs/hackathon-service-design.md §3
                                           for the authoritative route map)
/hackathons/create                        Host Wizard
/hackathons/[slug]                        Event overview
/hackathons/[slug]/register               Registration + team formation
/hackathons/[slug]/team/[teamId]          Team dashboard
/hackathons/[slug]/team/[teamId]/submission  Submission workspace
/hackathons/[slug]/venue                  Spatial venue (WebSocket avatar presence)
/hackathons/[slug]/venue/brandberg        Judges-only room (gated)
/hackathons/[slug]/judge                  Judge dashboard (scoped token required)
/hackathons/[slug]/leaderboard            Public leaderboard
/hackathons/[slug]/gallery                Public submission gallery + Community Choice voting
/hackathons/[slug]/organizer              Organizer console
/hackathons/[slug]/spectate               Read-only spectator view
/hackathons/[slug]/survey                 Post-event survey
/institutions     Bank packs + rails (BIAN landscapes: docs/institutions/)
/audit            audit_events list
/notifications    Queue + send demo
```

## SQL domain → frontend map

| Domain (migrations) | Product UI |
|---|---|
| `sandbox_applications` + regulators / rails / agreements / activity / exit | `/apply`, `/lifecycle` |
| `buffr_reglens_runs` / findings | `/observation` RegLens tab |
| `regulator_directives` / `committee_meetings` | `/observation` Directives tab |
| `oauth_clients` / consents | `/tpp` (via `/ob`) |
| AIS accounts / balances / txns | `/tpp` (via `/ais`) |
| CoF confirmations | `/tpp` (via `/cof`) |
| CoP verifications | `/tpp` (via `/cop`) |
| PIS payments / beneficiaries | `/tpp` (via `/pis`) |
| Namclear / IPS / NISS / SADC / card / emoney / channel | `/nps` + `/observation` deck/nps |
| `economics_*` / PSD-10 monitor | `/economics` + `/observation` deck/nps |
| `nps_roadmap_*` | `/nps-roadmap` |
| `ob_payment_quotes` | `/tpp` (quote-then-pay via `/pis`) |
| `ledger_*` / `reconciliation_*` | API `/ledger` (no dedicated nav yet) |
| `evidence_*` | `/lifecycle` evidence panel + `/observation` |
| FMI PSD artefacts | `/regulators/fmi/*` (Deck / operator) |
| `marketplace_listings` / `vendor_scorecards` / `corporate_challenges` | `/marketplace` |
| `workspaces` | `/workspaces` |
| `synthetic_*` / bank sample txs | `/data` (catalog via `/synthetic/catalog`; sample txs via `/bank/transactions`) |
| `namqr_*` orchestration | `/namqr` (payload → `/namqr/trust-checks` → `/namqr/transactions`) |
| `dlt_*` / `ml_*` / `tokenisation_*` / `gfin_share_*` | `/dlt`, `/ml`, `/tokenisation`, `/regulators/gfin/shares` |
| `institutions` / rails | `/institutions` |
| `hackathon_*` | `/hackathons` |
| `audit_events` | `/audit` |
| `notifications` | `/notifications` |
| `sessions` / identity orgs | Demo headers until IdP |

## Production hosts

```text
buffrsandbox.com              Marketing
app.buffrsandbox.com          Product UI
api.buffrsandbox.com          Gateway
ais.buffrsandbox.com          Open banking
data.buffrsandbox.com         Synthetic data API
docs.buffrsandbox.com         Docs
```
