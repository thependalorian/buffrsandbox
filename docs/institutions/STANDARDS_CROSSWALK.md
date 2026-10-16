---
status: reference
owner: Product owner
last_reviewed: 2026-10-14
supersedes:
superseded_by: 
---

# Standards crosswalk (Buffr Sandbox institutions)

Maps external standards vocabulary to Buffr Sandbox surfaces. Landscapes in this
folder cite BA codes and OB roles from here — do not invent parallel glossaries.

**Not Namibia law.** UK OBIE / Pay.UK / SWIFT RA materials are comparative reference
for sandbox design. Namibia OB v1.0 + BoN PSP guidance remain the local frame.

---

## 1. ISO 20022 Business Areas (selected)

Source: `ISO20022_BusinessAreas.pdf` (ISO 20022 RA catalogue). Four-character codes
appear in Message Identifiers. Buffr does **not** generate ISO 20022 XML.

| BA code | Business area (RA) | Buffr landscape use |
|---|---|---|
| `pain` | Payments Initiation | PISP / payment order domains (`/pis`) |
| `pacs` | Payments Clearing & Settlement | Sandbox FMI: Namclear ACH (`/namclear`), IPS (`/ips`), NISS RTGS (`/niss`) — not live NPS |
| `camt` | Cash Management | AIS balances / cash reporting framing |
| `acmt` | Account Management | Account product domains + AIS list accounts |
| `remt` | Payments Remittance Advice | Documented-gap |
| `reda` | Reference Data | Party / institution reference (synthetic) |
| `auth` | Authorities | Observation Deck / regulator workflow (platform) |
| `caaa` / `cain` / `catp` | Card acceptor / issuer / ATM | Cards domains = AIS balance stubs only |
| `fxti` / `fxtr` | FX trade initiation / trade | Forex product labels only |
| `blti` / `bltr` | Bank loan trade | Loan product balance stubs only |
| `seis`…`seev` | Securities suite | Out of sandbox scope |
| `tsin` / `tsrv` | Trade services | Out of sandbox scope |

Institution landscapes tag OE payment domains with `pain`; account domains with `acmt`
or `camt` as appropriate.

---

## 2. CoF vs CoP (do not confuse)

| | **CoF — Confirmation of Funds** | **CoP — Confirmation of Payee** |
|---|---|---|
| Question | Are funds available for amount X? | Does the payee **name** match the account? |
| Namibia OB framing | AIS market use case on balances | Sandbox reference capability (no Namibian CoP mandate claimed) |
| UK comparative | — | OBIE CoP / Pay.UK; CRM Code is separate |
| Buffr service | `cof-service` | `cop-service` |
| Gateway | `POST /cof/confirmations` | `POST /cop/verifications` |
| Scope | `sandbox:funds.confirm` (a sandbox extension) | `sandbox:payee.verify` (a sandbox extension) |
| Audit table | `cof_audit_logs` | `cop_audit_logs` |
| Upstream | Bank account balance | Bank payee-check (customer `display_name`) |

**CRM (Contingent Reimbursement Model)** — UK APP-scam reimbursement / warning code.
Documented-gap only in Buffr: no liability engine, no CRMDisplayIndicator persistence.

### CoP result codes (sandbox)

Aligned to UK CoP outcome shapes (exact / close / no match / unavailable):

| Code | Meaning |
|---|---|
| `MATCH` | Exact normalised name match |
| `CLOSE_MATCH` | Partial / close match; may include `suggested_name` |
| `NO_MATCH` | Name does not correspond |
| `ACCOUNT_UNAVAILABLE` | Account missing or faulted |
| `UPSTREAM_UNAVAILABLE` | Bank simulator unreachable |

### UK CoP journey → Buffr mapping

| UK / OBIE draft theme | Buffr |
|---|---|
| CoP call by PISP before payment | TPP console panel + `POST /cop/verifications` |
| CoP call by ASPSP during auth | Documented-gap (no bank channel UI) |
| Exact / close / no match / unavailable | `cop_result` type_definition |
| CRM warnings beside CoP | Documented-gap (comparative only) |
| OBCOP1 / risk blocks in OB API | Not implemented (sandbox JSON only) |

---

## 3. Open banking enrollment (comparative)

Source: `Enrolling-Onto-Open-Banking-Guide.pdf` (Open Banking Limited). Extracted text
in crawl metadata is sparse (structure-heavy PDF); themes used here:

- Participant onboarding, directory / enrolment, and certificate lifecycle are **UK
  Open Banking ecosystem** concepts.
- Buffr analogue: TPP `POST /ob/register` + consent PAR/PKCE + sandbox scopes — **not**
  a national directory enrolment.

Do not claim Buffr replaces BoN PSP licensing or a national OB directory.

---

## 4. PrivacyStatement skip

`ISO20022_PrivacyStatement.pdf` is the **SWIFT website privacy notice** for the ISO
20022 Registration Authority site. It is **not** a payments message standard and is
**out of scope** for institution landscapes.

---

## 5. buffr-connect AIS parity (cite only)

Prior art in `buffr-connect/banks/*` (Next.js mock ASPSPs) — **not** ported into
Buffr Sandbox. Parity notes for landscapes:

| Pack | Typical AIS shape |
|---|---|
| FNB | `GET /api/accounts`, balances, transactions (no `/api/ais` prefix) |
| SB / BW / NED | `GET /api/ais/accounts`, balance(s), transactions |

Buffr Sandbox consolidates all packs behind `bank-simulator-service` + `/ais`.

---

## 5b. Payment rails (ACH vs instant vs RTGS)

| Rail | Buffr | Notes |
|---|---|---|
| On-us | Bank simulator | Same-institution only |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` | ACH batch; NRTC is **not** an ACH stream |
| INSTANT (NRTC alias) | `/pis` → `/ips` → `/niss` | 24/7 irrevocable push; CoP optional on IPS trust path |
| High-value RTGS | `/niss/settlements/rtgs` | Gross; no ACH batch |
| Cross-border CMA LV | `/sadc-rtgs` | PSDIR-10 TCIB from 2027-04-01 (sandbox clock) |

CoP (`/cop`) may be called by IPS before confirm (SIIPS trust posture). CoF remains
balance check only. Full architecture: `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules).

### Masterclass rail doctrine (companion)

Workspace `DIGITAL_BANKING_MASTERCLASS_FULL_GUIDE.md` requires **rail-aware** routing
(card / EFT / e-money / instant / RTGS). Buffr maps:

| Masterclass rail | Determination emphasis | Buffr |
|---|---|---|
| EFT | PSD-9 | Namclear EnDo/EnCr |
| Instant | NPS 2030 + PSD-11 interchange | IPS |
| RTGS | NISS participation (PSD-6) | NISS |
| Card | PSD-4 | `/card` (`card-service`); PIS `CARD` |
| E-money | PSD-3 | `/emoney` (`emoney-service`) |
| NAMQR | NAMQR Code Standards | `qr-service` (payload → trust-check → orchestrate); product `/namqr` |
| Channel playbooks | Masterclass §§80–84 | `/channel` (`channel-service`) |
| NPS 2030 ritual | Masterclass §107 | `/nps-roadmap` (`nps-roadmap-service`) |
| PSD-10 fee / capital monitor | Masterclass §79 / Gazette 8816 | `/economics` (`economics-service`) |

Regulatory index: `docs/DESIGN_SYSTEM.md` Section 4b (NPS FMI Rail Representation Rules) (Intelligence full PSD table + masterclass
hierarchy). Do not invent PSD codes.

---

## 6. Source paths

| Asset | Path |
|---|---|
| ISO BA list | `crawl4AI-agent-v2/banking_standards_data/pdfs/ISO20022_BusinessAreas.pdf` |
| CoP / CRM draft | `…/pdfs/CoP-CRM-Draft-Standards-070721.pdf` |
| Enrollment guide | `…/pdfs/Enrolling-Onto-Open-Banking-Guide.pdf` |
| Privacy (skip) | `…/pdfs/ISO20022_PrivacyStatement.pdf` |
| Product evidence | `LifeCompass/consolidated_banks/{FNB,Standard_Bank,Bank_Windhoek,Nedbank}_Namibia` |
| NamPost research | `fin-agent-kg/documents/nampost_namibia/NAMPOST_SERVICE_LANDSCAPE.md` |
