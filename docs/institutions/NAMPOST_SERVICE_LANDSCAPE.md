---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
supersedes:
superseded_by: 
---

# NamPost — Service Landscape (BIAN-aligned, Buffr Sandbox canon)

**Institution code:** `NAMPOST`  
**Legal / brand:** Namibia Post Limited (NamPost Savings Bank / postal financial services)  
**Sandbox role:** Host bank pack (postal bank) / mock ASPSP — **not** a full postal operator runtime  
**Org seed:** `nampost-bank` (`0012_host_bank_organizations.sql`)  
**Document type:** Buffr Sandbox **in-repo canon** for builders and supervisors.

**BIAN BA pack:** [nampost/bian/](./nampost/bian/) — nine-file shape plus fee highlights from Financial Services Fees 2025/26; mail/courier stay Documented-gap here and in landscape BA 2–4.  
**Research source (adapted, not a stub pointer):**  
`fin-agent-kg/documents/nampost_namibia/NAMPOST_SERVICE_LANDSCAPE.md`  
(+ short form `NAMPOST_SERVICE_LANDSCAPE_SHORT_5_PAGE.md`).

**Buffr Sandbox fidelity overrides** any implication of a full SOE runtime.  
**Standards:** [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)

**Fidelity legend:** Live = platform API today · Seeded = synthetic product/account · Documented-gap = mapped, not executed.

---

## 1. Fidelity summary

| Question | Answer |
|---|---|
| Does sandbox NamPost equal the full NamPost SOE? | **No.** Mail, courier, hybrid mail, retail network, and most agency services are Documented-gap. |
| Does it model postal-bank products honestly? | **Yes** — SmartCard-style transactional, call/savings, fixed deposit, G2P disbursement. **No** credit/loan/forex (no credit licence posture). |
| Supervisors in sludge context | BoN (banking / NPS) + often **CRAN** (postal Chapter VII / MoU) via `application_regulators` |
| Open banking | AIS / PISP / CoF / CoP Live on shared unbundled stack |

### Visual landscape

![NamPost BIAN service landscape](./figures/nampost-service-landscape.svg)

### Operating context (research — Documented)

From research landscape / short form (FY 2024 framing): ~N$1.12B revenue; ~1.8M customers; ~N$6.2B deposits under BoN; 180+ post offices / 147 branches across 14 regions; Financial Services ~78% revenue, Mail & Logistics ~20%, Digital & Third-Party ~2%. Sandbox does **not** simulate these volumes.

---

## 2. Five NamPost business areas vs sandbox

| NamPost business area | Research domains | Sandbox posture |
|---|---|---|
| **1. Financial Services & Banking** | FS-01…FS-12 | Partial Seeded + OB Live |
| **2. Mail & Logistics** | ML-01…ML-08 | Documented-gap |
| **3. Digital & Third-Party** | DT-01…DT-06 | Partial (G2P account Seeded) |
| **4. Retail Channel Network** | RC-01…RC-05 | Documented-gap |
| **5. Business Support & Governance** | BS-01…BS-09 | Documented-gap (Deck is Buffr platform, not NamPost EXCO) |

---

## 3. Business Area 1 — Financial Services & Banking

| Domain ID | Service domain | Research summary | BIAN pattern | ISO BA | Fidelity | Sandbox surface |
|---|---|---|---|---|---|---|
| FS-01 | Core Transactional Banking | SmartCard transactional; NAMPAY sort 886-000 | Account Fulfilment | acmt | Seeded | SmartCard Savings · AIS |
| FS-02 | Savings & Investment | Call, notice, fixed, SAYE-style | Deposit Account | camt | Seeded | Call Account; SmartSaver; Fixed Deposit · AIS |
| FS-03 | Payment Services | EFT, postal/money orders, inter-bank | Payment Order | pain | Live (OB) / Documented-gap (postal orders) | `/pis` On-us; EnCR/EnDo via `/namclear`; INSTANT via `/ips` |
| FS-04 | Card Services | SmartCard 911/922; VISA contactless | Card Authorization | caaa | Live (sandbox) / Documented-gap (issuance) | `/card` auth; issuance lifecycle not simulated |
| FS-05 | Digital Banking | MyNamPost app / Project Sky | eBranch | — | Documented-gap | No app channel |
| FS-06 | Bancassurance | Funeral cover distribution | Product Sales | — | Documented-gap | Not seeded |
| FS-07 | Treasury & Funding | Wholesale deposits, funding lines | Corporate Treasury | camt | Documented-gap | Not simulated |
| FS-08 | Loan & Credit | PostFin lending | Consumer Loan | blti | Documented-gap | **Explicitly not seeded** (no credit licence posture) |
| FS-09 | Customer Account Management | KYC/CDD lifecycle | Customer Agreement | reda | Seeded (thin) | Synthetic customers |
| FS-10 | Financial Accounting | BoN reporting | Financial Accounting | auth | Documented-gap | Observation Deck ≠ NamPost GL |
| FS-11 | Interest Rate Management | Savings rate positioning | ALM | camt | Documented-gap | No accrual engine |
| FS-12 | ATM Network (Planned) | Pilot framing in research | ATM Ops | catp | Documented-gap | Not simulated |
| FS-OB-AIS | Account information | Namibia OB AIS | — | acmt/camt | Live | `/ais` |
| FS-OB-PIS | Payment initiation | Domestic PISP types | — | pain | Live | `/pis` |
| FS-OB-COF | Confirmation of funds | Balance snapshot | — | camt | Live | `/cof` |
| FS-OB-COP | Confirmation of payee | Name match | — | pain | Live | `/cop` |

### Seeded products (honest postal-bank pack)

| Product | `product_category` |
|---|---|
| SmartCard Savings | TRANSACTIONAL |
| Call Account | SAVINGS |
| SmartSaver | SAVINGS |
| Fixed Deposit | FIXED_DEPOSIT |
| Social Grant Disbursement Account | G2P_DISBURSEMENT |

**Explicitly not seeded:** personal loan, home loan, vehicle finance, credit card, forex, business credit.

---

## 4. Business Area 2 — Mail & Logistics

| Domain ID | Service domain | Research summary | Fidelity |
|---|---|---|---|
| ML-01 | Domestic Mail | Priority, ordinary, registered | Documented-gap |
| ML-02 | International Mail | EMS / UPU track & trace | Documented-gap |
| ML-03 | Courier Express | Overnight / same-day corridors | Documented-gap |
| ML-04 | International Courier | Global partnerships | Documented-gap |
| ML-05 | Fleet Operations | Vehicles, destinations, km | Documented-gap |
| ML-06 | Temperature-Controlled Logistics | Cold chain / vaccine | Documented-gap |
| ML-07 | Postal Infrastructure | Postal codes, PO boxes | Documented-gap |
| ML-08 | Customs Clearance | CN22/CN23, on-site customs | Documented-gap |

---

## 5. Business Area 3 — Digital & Third-Party

| Domain ID | Service domain | Research summary | Fidelity | Sandbox note |
|---|---|---|---|---|
| DT-01 | Hybrid Mail Center | Digital-to-physical print | Documented-gap | — |
| DT-02 | Third-Party Bill Payments | Branch bill collection | Documented-gap | — |
| DT-03 | Social Cash Grant Distribution | MoF / PoPs / mobile teams | Seeded (thin) | G2P **account category** only — not MoF grant ops |
| DT-04 | Digital Postal Products | Digital stamps / money orders | Documented-gap | — |
| DT-05 | E-Statement & Bulk SMS | Notifications | Documented-gap | — |
| DT-06 | Agency Services | Airtime, gadget sales | Documented-gap | — |

---

## 6. Business Area 4 — Retail Channel Network

| Domain ID | Region | Coverage (research) | Fidelity |
|---|---|---|---|
| RC-01 | Central | Windhoek, Gobabis, Okahandja, Rehoboth | Documented-gap |
| RC-02 | South | Keetmanshoop, Mariental, Luderitz, Oranjemund | Documented-gap |
| RC-03 | North East | Tsumeb, Rundu, Katima Mulilo | Documented-gap |
| RC-04 | North West | Oshakati, Ondangwa, Outapi, Ohangwena | Documented-gap |
| RC-05 | Erongo | Walvis Bay, Swakopmund, Otjiwarongo, Outjo | Documented-gap |

Network stats (180+ offices, sole-provider rural branches) are research context only — no branch graph in sandbox.

---

## 7. Business Area 5 — Business Support & Governance

| Domain ID | Service domain | Research role | Fidelity |
|---|---|---|---|
| BS-01 | Corporate Finance | Planning, budgeting, payroll | Documented-gap |
| BS-02 | Financial Services Division | Savings bank / treasury / cards | Documented-gap |
| BS-03 | Human Resources | Workforce / training | Documented-gap |
| BS-04 | Technology & IT | Project Sky, platforms | Documented-gap |
| BS-05 | Marketing & Communications | Brand / CSI | Documented-gap |
| BS-06 | Mail & Logistics Services | Ops leadership | Documented-gap |
| BS-07 | Enterprise Risk Management | Risk register / BCP | Documented-gap |
| BS-08 | Internal Audit | Assurance | Documented-gap |
| BS-09 | Legal, Compliance & Governance | BoN, CRAN, NAMFISA, UPU liaison | Documented-gap |

Buffr Observation Deck and Buffr RegLens are **platform** supervisor tools — not NamPost EXCO substitutes.

---

## 8. Open banking + supervisor mapping

| Concern | Buffr |
|---|---|
| ASPSP pack | `institution_code=NAMPOST` |
| AIS / PISP / CoF / CoP | Unbundled `/ais` `/pis` `/cof` `/cop` + `/ob` consent |
| BoN | Default dual peer on applications |
| CRAN | Assign when postal / USSD / ICT / MoU-sludge rails apply (`0021`) |
| Exit | Evidence never a postal or banking licence |

---

## 9. Gaps vs full NamPost (research) landscape

1. No mail, courier, fleet, customs, hybrid mail.
2. No 180-branch retail network model.
3. No SmartCard 911/922 issuance lifecycle or VISA contactless.
4. No PostFin lending, funeral bancassurance, or treasury wholesale deposits.
5. No Project Sky / MyNamPost digital banking app.
6. G2P is an account category, not Ministry of Finance grant distribution ops.
7. CRM / APP liability — comparative UK only ([STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)).

---

## 10. Source of truth

- BIAN BA pack: [nampost/bian/](./nampost/bian/)
- Products: `apps/synthetic-data-service/src/seed.ts` (`code: 'NAMPOST'`)
- Ledger: `apps/bank-simulator-service`
- Research source: `fin-agent-kg/documents/nampost_namibia/NAMPOST_SERVICE_LANDSCAPE.md`
- Index: [README.md](./README.md)

**Footer:** Research source is fin-agent-kg; **Buffr Sandbox fidelity overrides** any implication of full SOE runtime.
