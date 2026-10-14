---
status: reference
owner: Product owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Bank Windhoek — Service Landscape (BIAN-aligned)

**Institution code:** `BW`  
**Legal / brand:** Bank Windhoek  
**Sandbox role:** Host bank / mock ASPSP  
**Org seed:** `bank-windhoek` (`0012_host_bank_organizations.sql`)  
**Document type:** Buffr Sandbox institution map — not Bank Windhoek internal architecture.

**Evidence:** LifeCompass `consolidated_banks/Bank_Windhoek` crawls + AFS mentions (EasyWallet).  
**Standards:** [STANDARDS_CROSSWALK.md](./STANDARDS_CROSSWALK.md)

---

## 1. Fidelity summary

| Question | Answer |
|---|---|
| Full bank behaviour in sandbox? | **No** — synthetic packs + OB rails. |
| Real product names represented? | **Yes** — Ordinary Current, Selekt tiers, Vibe, EasySave, Solo, etc. |
| BIAN domains as runtimes? | **No** — shared simulator + unbundled OB. |

---

## 2. Business areas (BIAN)

| Business Area | Bank Windhoek emphasis | Sandbox today |
|---|---|---|
| **Reference & Party Data** | Retail + agri + SME | Synthetic customers |
| **Sales & Service** | Branch + EasyWallet | Documented-gap |
| **Operations & Execution** | Payments, Selekt, VAF | AIS + PIS + CoF + CoP |
| **Risk & Compliance** | Credit, BoN | Fault-injection accounts |
| **Business Support** | Local ops | Out of scope |

---

## 3. Service domains and products

### 3.1 Operations & Execution — seeded products

| Domain ID | Service domain | Seeded product(s) | Category | ISO BA | Surface |
|---|---|---|---|---|---|
| BW-OE-01 | Current account | Ordinary Current; Selekt Gold; Selekt Platinum; Selekt Red; EasySave Basic | TRANSACTIONAL | acmt | AIS |
| BW-OE-02 | Deposit / savings | Call Deposit | SAVINGS | camt | AIS |
| BW-OE-03 | Term / notice | Notice Deposit; Fixed Deposit | FIXED_DEPOSIT | camt | AIS |
| BW-OE-04 | Card account | Credit Card | CREDIT_CARD | caaa | AIS stub |
| BW-OE-05 | Consumer loan | Personal Loan | PERSONAL_LOAN | blti | AIS stub |
| BW-OE-06 | Mortgage | Home Loan | HOME_LOAN | blti | AIS stub |
| BW-OE-07 | Asset finance | Vehicle and Asset Finance | VEHICLE_FINANCE | blti | AIS stub |
| BW-OE-08 | Foreign currency | Customer Foreign Currency Account | FOREX | fxti | AIS stub |
| BW-OE-09 | Business current | Business Current Account | BUSINESS | acmt | AIS |
| BW-OE-10 | Youth / student | Vibe Account; Solo Account | YOUTH_STUDENT | acmt | AIS |
| BW-OE-11 | Payment order | On-us / EnCR / EnDo / INSTANT (NRTC alias) | — | pain | `/pis` → Namclear or IPS → NISS |
| BW-OE-12 | Confirmation of funds | CoF | — | camt | `/cof` |
| BW-OE-13 | Confirmation of payee | CoP | — | pain | `/cop` |

### 3.2 Sales & Service (documented-gap)

| Domain ID | Service domain | Notes |
|---|---|---|
| BW-SS-01 | EasyWallet | AFS/crawl evidence; not seeded as balance product |
| BW-SS-02 | Agri Current / Agri-Selekt | Crawl evidence; Documented-gap in seed |
| BW-SS-03 | Fuel Debit / card issuance ops | Documented-gap |

### 3.3 Risk & Compliance (partial)

| Domain ID | Service domain | Sandbox |
|---|---|---|
| BW-RC-01 | Fault / fraud simulation | `error_behavior` |
| BW-RC-02 | Regulatory reporting | Not simulated |

---

## 4. Open banking mapping

| OB use case | Path | Pack |
|---|---|---|
| ASPSP | `institution_code=BW` | Yes |
| AIS / PISP / CoF / CoP | `/ais` `/pis` `/cof` `/cop` | Yes |
| Consent | `/ob` | Shared |

---

## 5. buffr-connect AIS parity (cite only)

Prior art: `buffr-connect/banks/bank-windhoek` — `GET /api/ais/accounts`, account IDs
`bwk_{account_number}`. Not ported.

---

## 6. Gaps to “real bank” behaviour

1. Selekt tiers are product labels, not fee engines.
2. Agri products and EasyWallet not seeded as accounts.
3. No VAF collateral / home-loan origination.
4. CRM warnings — comparative only.

---

## 7. Source of truth in code

- Products: `apps/synthetic-data-service/src/seed.ts` (`code: 'BW'`)
- Ledger: `apps/bank-simulator-service`
- Index: [README.md](./README.md)
