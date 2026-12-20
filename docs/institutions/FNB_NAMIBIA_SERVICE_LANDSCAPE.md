---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
supersedes:
superseded_by: 
---

# FNB Namibia — Service Landscape (BIAN-aligned)

**Institution code:** `FNB`  
**Legal / brand:** First National Bank Namibia  
**Sandbox role:** Host bank / mock ASPSP  
**Org seed:** `fnb-na` (`0012_host_bank_organizations.sql`)  
**Document type:** Buffr Sandbox institution map — not FNB internal architecture; not a BoN filing.

**BIAN BA pack:** [fnb-namibia/bian/](./fnb-namibia/bian/) — nine-file shape (products through eWallet digital).  
**Evidence:** LifeCompass `consolidated_banks/FNB_Namibia` crawls + `fin-agent-kg/documents/fnb_namibia/` (Retail Pricing Guide July 2025).  
**Standards:** [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)

---

## 1. Fidelity summary

| Question | Answer |
|---|---|
| Does FNB in the sandbox behave like a full retail bank? | **No.** Synthetic product packs + OB rails + ledger stubs. |
| Are real FNB product *names* represented? | **Yes** — crawl/AFS-backed names in seed (CardWise, DigiPlus, cheque tiers, etc.). |
| Are BIAN domains executable services? | **No** — planning language; runtime is shared `bank-simulator-service` + unbundled OB. |

### Visual landscape

![FNB Namibia BIAN service landscape](./figures/fnb-namibia-service-landscape.svg)

---

## 2. Business areas (BIAN)

| Business Area | FNB emphasis (market) | Sandbox today |
|---|---|---|
| **Reference & Party Data** | Customer, KYC, party roles | Synthetic customers only |
| **Sales & Service** | Branches, app, Premier, eWallet | Documented-gap (channel) |
| **Operations & Execution** | Payments, cards, lending ops | AIS + PIS + CoF + CoP on synthetic accounts |
| **Risk & Compliance** | Credit, fraud, BoN reporting | Fault-injection accounts only |
| **Business Support** | Finance, HR, IT | Out of scope |

---

## 3. Service domains and products

### 3.1 Operations & Execution — accounts and products (seeded)

| Domain ID | Service domain | Seeded product(s) | Category | ISO BA | Surface |
|---|---|---|---|---|---|
| FNB-OE-01 | Current / cheque | CardWise Zero Basic Bank Account; Gold Cheque Account; Premier Cheque Account; DigiPlus Account; BankWise Account | TRANSACTIONAL | acmt | AIS |
| FNB-OE-02 | Deposit account | Savings Account; Tax-Free Savings Account | SAVINGS | camt | AIS |
| FNB-OE-03 | Term deposit | Fixed Deposit Account | FIXED_DEPOSIT | camt | AIS |
| FNB-OE-04 | Card account | Gold Credit Card; Platinum Credit Card | CREDIT_CARD | caaa | AIS stub |
| FNB-OE-05 | Consumer loan | Personal Loan | PERSONAL_LOAN | blti | AIS stub |
| FNB-OE-06 | Mortgage | Home Loan; EasyBond | HOME_LOAN | blti | AIS stub |
| FNB-OE-07 | Asset finance | Vehicle and Asset Finance | VEHICLE_FINANCE | blti | AIS stub |
| FNB-OE-08 | Foreign currency | Global Account | FOREX | fxti | AIS stub |
| FNB-OE-09 | Business current | BusinessWise Account | BUSINESS | acmt | AIS |
| FNB-OE-10 | Youth / student | Future Account | YOUTH_STUDENT | acmt | AIS |
| FNB-OE-11 | Payment order | On-us / EnCR / EnDo / INSTANT (NRTC alias) | — | pain | `/pis` → Namclear or IPS → NISS |
| FNB-OE-12 | Confirmation of funds | Balance snapshot CoF | — | camt | `/cof` |
| FNB-OE-13 | Confirmation of payee | Name match CoP | — | pain | `/cop` |

### 3.2 Sales & Service (documented-gap)

| Domain ID | Service domain | Notes |
|---|---|---|
| FNB-SS-01 | Branch / eBranch | Not in sandbox |
| FNB-SS-02 | eWallet / digital wallet | Strong AFS evidence; not a seeded balance product |
| FNB-SS-03 | Loan origination | Loan *accounts* are balance stubs only |

### 3.3 Risk & Compliance (partial)

| Domain ID | Service domain | Sandbox |
|---|---|---|
| FNB-RC-01 | Fraud / fault scenarios | `error_behavior` accounts |
| FNB-RC-02 | Regulatory reporting | Not simulated |

---

## 4. Open banking mapping (Namibia OB v1.0)

| OB role / use case | Buffr path | FNB pack |
|---|---|---|
| ASPSP / Data Provider | `institution_code=FNB` | Yes |
| AIS | `/ais/...` | Yes |
| PISP | `/pis/...` | Yes (synthetic ledger) |
| CoF | `/cof/confirmations` | Yes |
| CoP | `/cop/verifications` | Yes |
| Consent | `/ob` PAR + PKCE | Shared |

---

## 5. buffr-connect AIS parity (cite only)

Prior art: `buffr-connect/banks/fnb-namibia` — `GET /api/accounts`, balances, transactions
(**no** `/api/ais` prefix). Not ported; Buffr uses shared `/ais` + bank simulator.

---

## 6. Gaps to “real bank” behaviour

1. No interest accrual, statement cycles, or holds beyond CoF snapshot.
2. No card scheme clearing or credit-limit decisioning.
3. No loan amortization — synthetic balance row only.
4. No multi-currency settlement for Global Account.
5. No branch, call-centre, app, or eWallet channel simulation.
6. CRM / APP fraud warnings — comparative only ([STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)).

---

## 7. Source of truth in code

- BIAN BA pack: [fnb-namibia/bian/](./fnb-namibia/bian/)
- Products: `apps/synthetic-data-service/src/seed.ts` (`code: 'FNB'`)
- Ledger: `apps/bank-simulator-service`
- Categories: `db/migrations/0017_bank_product_categories.sql`
- Index: [README.md](./README.md)
