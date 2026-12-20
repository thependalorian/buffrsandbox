---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
supersedes:
superseded_by: 
---

# Standard Bank Namibia — Service Landscape (BIAN-aligned)

**Institution code:** `SB`  
**Legal / brand:** Standard Bank Namibia  
**Sandbox role:** Host bank / mock ASPSP  
**Org seed:** `standard-bank-na` (`0012_host_bank_organizations.sql`)  
**Document type:** Buffr Sandbox institution map — not Standard Bank Group internal architecture.

**BIAN BA pack:** [standard-bank-namibia/bian/](./standard-bank-namibia/bian/) — same nine-file shape as the Bank Windhoek pack (products through WhatsApp/PayPulse digital).  
**Evidence:** LifeCompass `consolidated_banks/Standard_Bank_Namibia` crawls + pricing PDFs.  
**Standards:** [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)

---

## 1. Fidelity summary

| Question | Answer |
|---|---|
| Full bank behaviour in sandbox? | **No** — synthetic packs + OB reference rails. |
| Real product names represented? | **Yes** — Basic Blue, Classic, Achiever, Pioneer, Digi Youth, etc. |
| BIAN domains as runtimes? | **No** — shared simulator + unbundled AIS/PIS/CoF/CoP. |

### Visual landscape

![Standard Bank Namibia BIAN service landscape](./figures/standard-bank-namibia-service-landscape.svg)

---

## 2. Business areas (BIAN)

| Business Area | Standard Bank Namibia emphasis | Sandbox today |
|---|---|---|
| **Reference & Party Data** | Retail + private banking segments | Synthetic customers |
| **Sales & Service** | Branch + digital banking / PayPulse | Documented-gap |
| **Operations & Execution** | Payments, cards, VAF, home loans | AIS + PIS + CoF + CoP |
| **Risk & Compliance** | Credit risk, BoN | Fault-injection accounts |
| **Business Support** | Group / local ops | Out of scope |

---

## 3. Service domains and products

### 3.1 Operations & Execution — seeded products

| Domain ID | Service domain | Seeded product(s) | Category | ISO BA | Surface |
|---|---|---|---|---|---|
| SB-OE-01 | Current account | Basic Blue Bank Account; Classic Bank Account; Achiever Bank Account | TRANSACTIONAL | acmt | AIS |
| SB-OE-02 | Deposit / savings | Savings Account | SAVINGS | camt | AIS |
| SB-OE-03 | Term deposit | Fixed Deposit | FIXED_DEPOSIT | camt | AIS |
| SB-OE-04 | Card account | Credit Card | CREDIT_CARD | caaa | AIS stub |
| SB-OE-05 | Consumer loan | Personal Unsecured Loan; Digital Overdraft | PERSONAL_LOAN | blti | AIS stub |
| SB-OE-06 | Mortgage | Home Loan | HOME_LOAN | blti | AIS stub |
| SB-OE-07 | Asset finance | Vehicle and Asset Finance | VEHICLE_FINANCE | blti | AIS stub |
| SB-OE-08 | Foreign currency | Foreign Currency Account | FOREX | fxti | AIS stub |
| SB-OE-09 | Business current | Business Current Account | BUSINESS | acmt | AIS |
| SB-OE-10 | Youth / student | Pioneer Account; Digi Youth Account | YOUTH_STUDENT | acmt | AIS |
| SB-OE-11 | Payment order | On-us / EnCR / EnDo / INSTANT (NRTC alias) | — | pain | `/pis` → Namclear or IPS → NISS |
| SB-OE-12 | Confirmation of funds | CoF | — | camt | `/cof` |
| SB-OE-13 | Confirmation of payee | CoP | — | pain | `/cop` |

### 3.2 Sales & Service (documented-gap)

| Domain ID | Service domain | Notes |
|---|---|---|
| SB-SS-01 | Private Banking / Prestige relationship | Premium ladder on site; not a separate runtime |
| SB-SS-02 | PayPulse / digital wallet | Channel evidence; not seeded as balance product |
| SB-SS-03 | Trade / treasury desks | Not in sandbox |

### 3.3 Risk & Compliance (partial)

| Domain ID | Service domain | Sandbox |
|---|---|---|
| SB-RC-01 | Fault / fraud simulation | `error_behavior` metadata |
| SB-RC-02 | Group risk reporting | Not simulated |

---

## 4. Open banking mapping

| OB use case | Path | Pack |
|---|---|---|
| ASPSP | `institution_code=SB` | Yes |
| AIS | `/ais/...` | Yes |
| PISP | `/pis/...` | Yes |
| CoF | `/cof/confirmations` | Yes |
| CoP | `/cop/verifications` | Yes |
| Consent | `/ob` | Shared |

---

## 5. buffr-connect AIS parity (cite only)

Prior art: `buffr-connect/banks/standard-bank-namibia` — `GET /api/ais/accounts`,
balance(s), transactions. Not ported.

---

## 6. Gaps to “real bank” behaviour

1. Fee / mandate engines for Basic Blue vs Achiever are labels only.
2. Digital Overdraft / VAF / home loan rows are balances, not origination workflows.
3. No forex dealing or nostro simulation.
4. CRM warnings — comparative only.

---

## 7. Source of truth in code

- BIAN BA pack: [standard-bank-namibia/bian/](./standard-bank-namibia/bian/)
- Products: `apps/synthetic-data-service/src/seed.ts` (`code: 'SB'`)
- Ledger: `apps/bank-simulator-service`
- Index: [README.md](./README.md)
