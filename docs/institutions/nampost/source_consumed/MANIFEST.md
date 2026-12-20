---
status: reference
owner: Platform lead
last_reviewed: 2026-11-09
---

# NamPost source_consumed — inventory

Purpose: one cleaned extract per published topic. BA packs cite these paths only.
Buffr Sandbox fidelity (Live / Seeded / Documented-gap) overrides any SOE-runtime implication in research files.

## Authority order (when sources conflict)

1. **Financial Services Fees 2025/26** — fee amounts
2. **Product detail pages** (SmartCards, Investment Products, Interest Rates, Funeral cover detail) — current product rules and premiums
3. **Channel pages** (Internet Banking & Mobile App, Banking Details, Social Cash Grant, Third Party Payments, Treasury, About Financial Services)
4. **FAQ crawl** — care Q&A; treat as secondary when it contradicts a current product page
5. **Research landscape** — organisational context only; not fee authority; not proof of sandbox runtime

## Known conflicts / gaps (do not paper over)

| Topic | Sources | Rule for BA / apps |
|---|---|---|
| Funeral premiums | Funeral detail page: N$5,000 / N$10,000 tiers (N$10.99…N$52.73). Insurance hub teaser: "N$9.99". FAQ: "only current cover N$4,000 effective 1 Dec 2012 at N$9.99". | Prefer funeral **detail** page for current tiers. Quote hub/FAQ as **stale or conflicting** Documented-gap; never invent a single reconciled premium. |
| FAQ completeness | Closed 2026-11-17: the live FAQ page lists all 26 Q&As and they are ingested in `customers/faq.md`. | The FAQ answers remain secondary to current product pages. |
| Payment security / VISA news | Title-only crawls (no article body). | Documented-gap; do not invent article prose. |
| Savings Bank Tariffs web page | LifeCompass page returns "Whoops, Page not found". | Use FS Fees 2025/26 extract instead. |

## File map

| Path | Role | Quality gate |
|---|---|---|
| `pricing/financial_services_fees_2025_2026.md` | Fee authority | Full table; OCR fixes noted |
| `products/smartcards.md` | Opening docs + benefits | Clean |
| `products/investment_products.md` | Call / notice / FTD / SAYE / My Choice | Clean; no nav |
| `products/interest_rates.md` | Rate tables + example | Clean |
| `products/funeral_cover.md` | Current premium board | Clean; conflict note |
| `products/money_orders.md` | Postal/money order definition | Clean; Documented-gap rail |
| `products/treasury.md` | Act 17 / guarantee framing | Clean; wholesale Documented-gap |
| `products/about_financial_services.md` | VISA / biometric / ATM framing | Clean; issuance Documented-gap |
| `channels/internet_banking_mobile_app.md` | NAMPAY / MyNamPost / cut-offs | Clean |
| `channels/banking_details.md` | Deposit remittance path | Clean |
| `channels/social_cash_grant.md` | MoF grant windows | Clean; ops Documented-gap |
| `channels/third_party_payments.md` | Bill collection / airtime | Clean; Documented-gap |
| `customers/faq.md` | All 26 Q&As (Funeral Cover 8, SmartCard 10, Social Cash Grant 8) | Clean; conflict notes above |
| `research/soe_service_landscape.md` | Full SOE research map | Context only |
| `regulatory/nampost_postal_financial_innovation_framework.md` | mba-agent framework copy | Not fee authority |
| `regulatory/nampost_smartcard_form_index.md` | mba-agent form index | Thin; Documented-gap depth |
| `triage_demote/` | Empty or chrome-only crawls (incl. title-only VISA news) | Do not cite as fee authority |

## Do not duplicate

- Do not keep a second copy of FS Fees under `products/` or `channels/`.
- Do not store raw nav-chrome HTML crawls beside cleaned extracts.
- Landscape at `docs/institutions/NAMPOST_SERVICE_LANDSCAPE.md` is Buffr canon; `research/soe_service_landscape.md` is the long research source it adapts.

## Added 2026-11-17

| File | Content | Status |
|---|---|---|
| `customers/online_shop_and_payment_terms.md` | Online shop and online payment system terms | Ingested, not yet distilled |
| `channels/mobile_team_payment_programme.md` | Social cash grant mobile team schedule, October to November 2025 snapshot | Ingested, not yet distilled |

The PostFin pages in the crawl (`/postfin`, who-may-apply, debt consolidation, credit life, contact) return a page-not-found body, so no PostFin product text exists to ingest. PostFin stays Documented-gap.
