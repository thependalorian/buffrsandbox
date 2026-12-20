---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
supersedes:
superseded_by: 
---

# Nedbank Namibia — Service Landscape (BIAN-aligned)

**Institution code:** `NED`  
**Legal / brand:** Nedbank Namibia  
**Sandbox role:** Host bank / mock ASPSP  
**Org seed:** `nedbank-na` (`0012_host_bank_organizations.sql`)  
**Document type:** Buffr Sandbox institution map — not Nedbank Group SA internal architecture.

**BIAN BA pack:** [nedbank-namibia/bian/](./nedbank-namibia/bian/) — same nine-file shape as the Bank Windhoek pack (products through MobiMoney digital).  
**Evidence:** LifeCompass `consolidated_banks/Nedbank_Namibia` crawls + Integrated Report mentions.  
**Standards:** [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)

**Note:** “Savvy Bundle” on some crawl pages links to nedbank.co.za (SA bleed). Sandbox uses
Namibia-evidenced Silver / Gold / Platinum naming instead.

---

## 1. Fidelity summary

| Question | Answer |
|---|---|
| Full bank behaviour in sandbox? | **No** — synthetic packs + OB rails. |
| Real product names represented? | **Yes** — Silver Pay-as-you-use, Gold Bundled, Platinum Bundle, Nedfleet, etc. |
| BIAN domains as runtimes? | **No** — shared simulator + unbundled OB. |

### Visual landscape

![Nedbank Namibia BIAN service landscape](./figures/nedbank-namibia-service-landscape.svg)

---

## 2. Business areas (BIAN)

| Business Area | Nedbank Namibia emphasis | Sandbox today |
|---|---|---|
| **Reference & Party Data** | Retail + business + agric | Synthetic customers |
| **Sales & Service** | Branch + MobiMoney | Documented-gap |
| **Operations & Execution** | Payments, Nedfleet, deposits | AIS + PIS + CoF + CoP |
| **Risk & Compliance** | Credit, BoN | Fault-injection accounts |
| **Business Support** | Local ops | Out of scope |

---

## 3. Service domains and products

### 3.1 Operations & Execution — seeded products

| Domain ID | Service domain | Seeded product(s) | Category | ISO BA | Surface |
|---|---|---|---|---|---|
| NED-OE-01 | Current account | Silver Pay-as-you-use Account; Gold Bundled Account; Platinum Bundle | TRANSACTIONAL | acmt | AIS |
| NED-OE-02 | Deposit / savings | Savings Account; Gold Combo Account | SAVINGS | camt | AIS |
| NED-OE-03 | Term deposit | Fixed Deposit | FIXED_DEPOSIT | camt | AIS |
| NED-OE-04 | Card account | Gold Credit Card | CREDIT_CARD | caaa | AIS stub |
| NED-OE-05 | Consumer loan | Personal Loan | PERSONAL_LOAN | blti | AIS stub |
| NED-OE-06 | Mortgage | Home Loan | HOME_LOAN | blti | AIS stub |
| NED-OE-07 | Asset finance | Nedfleet Vehicle Finance | VEHICLE_FINANCE | blti | AIS stub |
| NED-OE-08 | Foreign currency | Foreign Currency Account | FOREX | fxti | AIS stub |
| NED-OE-09 | Business current | Business Current Account | BUSINESS | acmt | AIS |
| NED-OE-10 | Youth / student | Student Account; Youth Account | YOUTH_STUDENT | acmt | AIS |
| NED-OE-11 | Payment order | On-us / EnCR / EnDo / INSTANT (NRTC alias) | — | pain | `/pis` → Namclear or IPS → NISS |
| NED-OE-12 | Confirmation of funds | CoF | — | camt | `/cof` |
| NED-OE-13 | Confirmation of payee | CoP | — | pain | `/cop` |

### 3.2 Sales & Service (documented-gap)

| Domain ID | Service domain | Notes |
|---|---|---|
| NED-SS-01 | MobiMoney wallet | IR / crawl evidence; not seeded as balance product |
| NED-SS-02 | PocketPOS / merchant acquiring | Documented-gap |
| NED-SS-03 | Agric Banking Bundle | Crawl evidence; Documented-gap in seed |

### 3.3 Risk & Compliance (partial)

| Domain ID | Service domain | Sandbox |
|---|---|---|
| NED-RC-01 | Fault / fraud simulation | `error_behavior` |
| NED-RC-02 | Regulatory reporting | Not simulated |

---

## 4. Open banking mapping

| OB use case | Path | Pack |
|---|---|---|
| ASPSP | `institution_code=NED` | Yes |
| AIS / PISP / CoF / CoP | `/ais` `/pis` `/cof` `/cop` | Yes |
| Consent | `/ob` | Shared |

---

## 5. buffr-connect AIS parity (cite only)

Prior art: `buffr-connect/banks/nedbank-namibia` — `GET /api/ais/accounts`, balance(s),
transactions. Not ported.

---

## 6. Gaps to “real bank” behaviour

1. Bundle fee logic for Silver/Gold/Platinum is labels only.
2. Nedfleet / home loan rows are balances, not instalment engines.
3. MobiMoney and merchant POS not simulated.
4. CRM warnings — comparative only.

---

## 7. Source of truth in code

- BIAN BA pack: [nedbank-namibia/bian/](./nedbank-namibia/bian/)
- Products: `apps/synthetic-data-service/src/seed.ts` (`code: 'NED'`)
- Ledger: `apps/bank-simulator-service`
- Index: [README.md](./README.md)
