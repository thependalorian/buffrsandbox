#!/usr/bin/env python3
"""Build self-contained nine-file BIAN BA packs from crawled corpora.

Reads fee brochures / ways-to-bank / fraud / contact pages from fin-agent-kg
(and Nedbank complete crawl where needed). Writes docs/institutions/<slug>/bian/.

Does not invent NAD fees. Does not overwrite bank-windhoek/bian/ (Bank Windhoek mirror).
"""

from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INST = ROOT / "docs" / "institutions"
WS = ROOT.parent.parent
FIN = WS / "fin-agent-kg" / "documents"

from scrub_bian_bodies import scrub_until_clean  # noqa: E402

SHARED_OPS_RAILS = """
## Clearing And Settlement (Buffr Sandbox rails)

| Stream | Surface |
|---|---|
| On-us | `/bank/:institution/payments` |
| EnCR / EnDo | `/pis` → `/namclear` → `/niss` |
| INSTANT (NRTC alias) | `/pis` → `/ips` → `/niss` |
| CoF | `/cof` |
| CoP | `/cop` (sandbox extension) |

These rails are synthetic. They are not live Namclear or IPS connectivity.
"""


def scrub(text: str) -> str:
    """text-only scrub (no URLs/links/pdf/aspx/mailto in bodies)."""
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\]\([^)]*\)", "", text)
    text = re.sub(r"\]\(", "", text)
    text = re.sub(r"!\[[^\]]*\]", "", text)
    text = re.sub(r"https?://\S+|www\.\S+|mailto:\S+", "", text)
    text = re.sub(r"\.pdf\b|\.aspx\b", "", text, flags=re.I)
    text = re.sub(
        r"!Banner(?:Image)?|!InlayImage|!icon|!CardImage|!SectionImage|!Search",
        "",
        text,
    )
    text = re.sub(r"(?i)<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def strip_crawl_chrome(text: str) -> str:
    """Drop crawler metadata / nav chrome; keep body after first real heading or ---."""
    lines = text.splitlines()
    start = 0
    for i, ln in enumerate(lines):
        if ln.startswith("# ") and i > 5:
            start = i
            break
        if ln.strip() == "---" and i > 3:
            start = i + 1
    body = "\n".join(lines[start:])
    cleaned: list[str] = []
    nav_run = 0
    for ln in body.splitlines():
        if ln.strip().startswith("* [") or ln.strip().startswith("- ["):
            nav_run += 1
            if nav_run > 8:
                continue
        else:
            nav_run = 0
        cleaned.append(ln)
    return scrub("\n".join(cleaned))


def read(path: Path) -> str:
    if not path.exists():
        return "### GAP — source not found"
    return strip_crawl_chrome(path.read_text(encoding="utf-8", errors="ignore"))


def write(path: Path, body: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    # Scrub body after frontmatter so regenerations stay text-only
    if body.startswith("---\n"):
        end = body.find("\n---\n", 4)
        if end >= 0:
            fm_block, rest = body[: end + 5], body[end + 5 :]
            body = fm_block + "\n\n" + scrub(rest)
        else:
            body = scrub(body)
    else:
        body = scrub(body)
    path.write_text(body.rstrip() + "\n", encoding="utf-8")
    w = len(re.findall(r"\S+", body))
    print(f"wrote {path.relative_to(ROOT)} words≈{w}")


def fm(doc_id: str, bank: str, area: str, domains: str, sources: list[str]) -> str:
    # Prefer source_consumed/ paths; rewrite crawl paths at call sites over time
    src = "\n".join(f"  - {s}" for s in sources)
    return f"""---
doc_id: {doc_id}
tier: sandbox_institution_ba
audience: sandbox_builder
bian_business_area: {area}
bian_service_domain: {domains}
institution: {bank}
curation_status: complete_self_contained
legal_basis: ETA_4_2019
currency_code: NAD
sandbox_fidelity: Live API / Seeded / Documented-gap
source_note: Self-contained Buffr Sandbox BIAN BA pack. Facts from cited sources under source_consumed/. Not a CBS. Not licensed advice.
source_files:
{src}
last_reviewed: 2026-11-09
embed: false
---
"""


def section_from_files(title: str, paths: list[Path], note: str = "") -> str:
    parts = [f"## {title}", ""]
    if note:
        parts += [note, ""]
    for p in paths:
        if not p.exists():
            parts += ["### GAP — source not found", ""]
            continue
        parts += ["### Source extract", "", read(p), ""]
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# Standard Bank Namibia
# ---------------------------------------------------------------------------

SB = FIN / "standard_bank_namibia"
SB_PRICING = [
    ("Basic Blue Bank Account", SB / "d001__12056_SBN_202520Pricing20Brochures_Basic20Blue20Account_WEB.md"),
    ("Classic Bank Account", SB / "d001__12506_SBN_202520Pricing20Brochures_Classic20Account_WEB.md"),
    ("Achiever Banking", SB / "d001__12506_SBN_202520Pricing20Brochures_Achiever20Banking_WEB.md"),
    ("Current Account", SB / "d001__12506_SBN_202520Pricing20Brochures_Current20Account_WEB.md"),
    ("Digi Youth Account", SB / "d001__12506_SBN_202520Pricing20Brochures_Digi20Youth20Account20Banking_WEB.md"),
    ("Pioneer Account", SB / "d001__12506_SBN_202520Pricing20Brochures_Pioneer20Account_WEB.md"),
    ("Savings Account", SB / "d001__12506_SBN_202520Pricing20Brochures_Savings20Account_WEB.md"),
    ("Senior Transact", SB / "d001__12506_SBN_202520Pricing20Brochures_Senior20Transact_WEB.md"),
    ("Credit Card", SB / "d001__12506_SBN_202520Pricing20Brochures_Credit20Card_WEB.md"),
    ("Prestige Banking", SB / "d001__10729_SBN_202520Pricing20Brochures_Prestige20Banking_WEB.md"),
    ("Private Banking Account", SB / "d001__12506_SBN_202520Pricing20Brochures_Private20Banking20Account_WEB.md"),
    ("Business Banking", SB / "d001__12506_SBN_202520Pricing20Brochures_Business20Banking_WEB.md"),
]


def curate_sb() -> None:
    base = INST / "standard-bank-namibia" / "bian"
    sources = [
        "fin-agent-kg/documents/standard_bank_namibia/",
        "LifeCompass/consolidated_banks/Standard_Bank_Namibia/",
        "apps/synthetic-data-service/src/seed.ts (code SB)",
    ]

    # PRODUCTS
    prod = [fm("sb_bian_ba_products", "Standard Bank Namibia", "Products",
               "Current Account; Deposit; Card; Loan; Payment Order", sources)]
    prod += [
        "# Products — Standard Bank Namibia",
        "",
        "BIAN Business Area: **Products**. This file is **self-contained**: fee tables below are copied from the 2025 SBN pricing brochures in `fin-agent-kg/documents/standard_bank_namibia/`.",
        "",
        "## Fee authority",
        "",
        "Primary: product pricing brochures (2025) listed under each product. Cross-cutting poster: `d001__202520Pricing_Bank20Charges20Poster.md`.",
        "When a product page disagrees with the brochure, the brochure wins. Business/CIB: business desk.",
        "",
        "## Sandbox seeded catalogue",
        "",
        "| Product | Category | Fidelity |",
        "|---|---|---|",
        "| Basic Blue Bank Account | TRANSACTIONAL | Seeded |",
        "| Classic Bank Account | TRANSACTIONAL | Seeded |",
        "| Achiever Bank Account | TRANSACTIONAL | Seeded |",
        "| Savings Account | SAVINGS | Seeded |",
        "| Fixed Deposit | FIXED_DEPOSIT | Seeded |",
        "| Credit Card | CREDIT_CARD | Seeded (AIS stub) |",
        "| Personal Unsecured Loan | PERSONAL_LOAN | Seeded (AIS stub) |",
        "| Digital Overdraft | PERSONAL_LOAN | Seeded (AIS stub) |",
        "| Home Loan | HOME_LOAN | Seeded (AIS stub) |",
        "| Vehicle and Asset Finance | VEHICLE_FINANCE | Seeded (AIS stub) |",
        "| Foreign Currency Account | FOREX | Seeded (AIS stub) |",
        "| Business Current Account | BUSINESS | Seeded |",
        "| Pioneer Account | YOUTH_STUDENT | Seeded |",
        "| Digi Youth Account | YOUTH_STUDENT | Seeded |",
        "",
        "Not seeded as balances: PayPulse wallet, Prestige/Private as separate runtimes, trade/treasury desks.",
        "",
        "## Consumer Banking",
        "",
        "### Current Account",
        "",
    ]
    for title, path in SB_PRICING:
        if "Credit" in title or "Business" in title or "Prestige" in title or "Private" in title:
            continue
        if "Savings" in title:
            continue
        prod += [f"#### {title}", "", read(path), ""]
    prod += ["### Savings Account", "", read(SB_PRICING[6][1]), ""]
    prod += [
        "## Cards",
        "",
        "### Credit Card",
        "",
        read(SB / "d001__12506_SBN_202520Pricing20Brochures_Credit20Card_WEB.md"),
        "",
        "## Premium and private (published brochures; Documented-gap as separate sandbox runtimes)",
        "",
        "### Prestige Banking",
        "",
        read(SB / "d001__10729_SBN_202520Pricing20Brochures_Prestige20Banking_WEB.md"),
        "",
        "### Private Banking Account",
        "",
        read(SB / "d001__12506_SBN_202520Pricing20Brochures_Private20Banking20Account_WEB.md"),
        "",
        "## Corporate / Business Banking",
        "",
        "### Business Banking pricing brochure",
        "",
        read(SB / "d001__12506_SBN_202520Pricing20Brochures_Business20Banking_WEB.md"),
        "",
        "## Loans and Deposits (sandbox)",
        "",
        "Seeded AIS stubs only for Personal Unsecured Loan, Digital Overdraft, Home Loan, Vehicle and Asset Finance, Fixed Deposit, Foreign Currency Account. Origination workflows are Documented-gap. Fee lines for those products: quote the matching brochure or branch — do not invent.",
        "",
        "## Bank charges poster (cross-cutting extract)",
        "",
        read(SB / "d001__202520Pricing_Bank20Charges20Poster.md"),
        "",
        "## Example questions",
        "",
        "- What is the monthly fee on Classic vs Basic Blue?",
        "- What does Digi Youth cost?",
        "- Debit card purchase fee on Achiever?",
        "- Is PayPulse a seeded account in the sandbox?",
        "",
    ]
    write(base / "ba_products.md", "\n".join(prod))

    # CHANNELS
    ch = [fm("sb_bian_ba_channels", "Standard Bank Namibia", "Channels",
             "Cross Channel; Channel Specific; Servicing", sources)]
    ch += [
        "# Channels — Standard Bank Namibia",
        "",
        "## Channel handoff summary",
        "",
        "| Need | Channel |",
        "|---|---|",
        "| Everyday banking | Internet Banking / App |",
        "| Wallet without SB account | PayPulse (`*140*6626#` or app stores) |",
        "| Business | Business Online |",
        "| FX | FX Banking portal |",
        "| Branch / ATM | Locate us |",
        "| Open banking (sandbox) | `/ais` `/pis` `/cof` `/cop` · `institution_code=SB` |",
        "",
        "## Cross Channel",
        "",
        "### Party Authentication",
        "",
        "Published logins (crawl): personal Internet Banking `ibanking.standardbank.com.na`; Business Online; FX Banking. Sandbox does not host these logins.",
        "",
        "### OTP and PIN rules for the assistant",
        "",
        "Never ask for PIN, OTP, or full card number in chat. Direct the customer to the bank's own channel.",
        "",
        section_from_files(
            "Channel Specific — Ways to bank",
            [SB / "d001__namibia__personal__ways-to-bank.md"],
            "Extract from personal ways-to-bank crawl.",
        ),
        section_from_files(
            "PayPulse",
            [
                SB / "d002__static_file__Namibia__Personal__pdfs__2024__July_2024__What_PayPulse_can_do_for_You_pdf.md",
                SB / "d001__static_file__Namibia__Personal__pdfs__PayPulse_Step-By-Step_Guide_pdf.md",
                SB / "d001__namibia__personal__ways-to-bank__paypulse-privacy-policy.md",
                SB / "d002__PAYPULSEMOBILEAPPLICATIONTERMSANDCONDITIONS2024.md",
            ],
            "PayPulse is Documented-gap as a sandbox balance product. Facts below are published channel facts.",
        ),
        section_from_files(
            "Business ways to bank",
            [SB / "d001__namibia__business__ways-to-bank.md"],
        ),
        "## Servicing",
        "",
        section_from_files(
            "Customer complaints process",
            [SB / "d002__namibia__personal__about-us__customer-complaints-process.md"],
        ),
        "## Example questions",
        "",
        "- How do I open PayPulse without a Standard Bank account?",
        "- Where do I log in to Internet Banking?",
        "- How do I complain?",
        "",
        "## GAP list",
        "",
        "- No sandbox simulation of IB/App/USSD sessions.",
        "- Branch/ATM graph not modelled.",
        "- Merchant acquiring Documented-gap.",
        "",
    ]
    write(base / "ba_channels.md", "\n".join(ch))

    # CUSTOMERS
    cu = [fm("sb_bian_ba_customers", "Standard Bank Namibia", "Customers",
             "Sales; Relationship Management; Customer Care", sources)]
    cu += [
        "# Customers — Standard Bank Namibia",
        "",
        "## Sales",
        "",
        "### Sales Product Selection",
        "",
        "Route by need using the seeded catalogue and brochure sections in `ba_products.md` (Basic Blue → Classic → Achiever → Digi Youth / Pioneer → Prestige / Private).",
        "",
        section_from_files(
            "Bank accounts overview (crawl)",
            [SB / "d001__namibia__personal__products-and-services__bank-accounts.md"],
        ),
        "## Relationship Management",
        "",
        "### Customer Relationship Management",
        "",
        "| Segment | Desk |",
        "|---|---|",
        "| Retail | Branch / digital |",
        "| Youth | Digi Youth / Pioneer |",
        "| Prestige / Private | Relationship desk (Documented-gap runtime) |",
        "| Business | Business Online / branch |",
        "",
        "### Customer Eligibility",
        "",
        "Eligibility bands are as published in each pricing brochure under `ba_products.md`. Do not invent income bands.",
        "",
        "### Customer Consent",
        "",
        "PayPulse privacy policy extract lives under Channels. General privacy: site legal pages in crawl.",
        "",
        "## Customer Care",
        "",
        section_from_files(
            "Complaints",
            [SB / "d002__namibia__personal__about-us__customer-complaints-process.md"],
        ),
        "### Card Case Management",
        "",
        "Lost/stolen card: use bank published contact / branch / IB freeze flows. Sandbox does not freeze live cards. Replacement card fees appear in brochures (e.g. N$202.50 on Basic Blue/Classic extracts).",
        "",
        "### Fraud handoff",
        "",
        "See `ba_finance_and_risk_management.md`. Never collect OTP/PIN in chat.",
        "",
        "## Example questions",
        "",
        "- Which account should a student open?",
        "- How do I complain about a fee?",
        "- What if my card is stolen?",
        "",
    ]
    write(base / "ba_customers.md", "\n".join(cu))

    # OPERATIONS
    op = [fm("sb_bian_ba_operations", "Standard Bank Namibia", "Operations",
             "Clearing And Settlement; Operational Services", sources)]
    op += [
        "# Operations — Standard Bank Namibia",
        "",
        "## Rules for this file",
        "",
        "- Fee engines are not executed in sandbox; quote brochure tables in `ba_products.md`.",
        "- Payment rails below are Buffr synthetic rails.",
        "",
        SHARED_OPS_RAILS,
        "## Operational Services",
        "",
        "### Customer Billing",
        "",
        "Monthly management, ATM, debit card, transfers, wallet send bands: see embedded tables in `ba_products.md` (self-contained copies of 2025 brochures).",
        "",
        "### Digital Overdraft / Digital Personal Loan terms (published)",
        "",
        section_from_files(
            "Digital lending terms",
            [
                SB / "d002__static_file__Namibia__Personal__pdfs__2025__Digital_Overdraft_Terms_and_Conditions_pdf.md",
                SB / "d002__static_file__Namibia__Personal__pdfs__2025__Digital_Personal_Loan_Terms_and_Conditions_pdf.md",
            ],
        ),
        section_from_files(
            "Internet Banking T&Cs",
            [SB / "d002__static_file__Namibia__Personal__pdfs__Ts_Cs__Standard_Bank_Namibia_Internet_Banking_T_Cs_pdf.md"],
        ),
        "## Accounting Services",
        "",
        "### Customer Position",
        "",
        "Sandbox AIS balances are synthetic snapshots. No interest accrual engine.",
        "",
        "## GAPs",
        "",
        "- No statement cycle simulation.",
        "- No forex dealing / nostro.",
        "- PayPulse ledger Documented-gap.",
        "",
        "## Example questions",
        "",
        "- How does an INSTANT payment clear in the sandbox?",
        "- Where are Classic monthly fees documented?",
        "",
    ]
    write(base / "ba_operations.md", "\n".join(op))

    # FINANCE RISK — use scam news page + complaints
    fr = [fm("sb_bian_ba_finance_and_risk_management", "Standard Bank Namibia", "Finance And Risk Management",
             "Fraud; Compliance; Credit Risk", sources)]
    fr += [
        "# Finance And Risk Management — Standard Bank Namibia",
        "",
        "## 1. Fraud emergency — what to do first",
        "",
        "1. Stop communicating with anyone asking for PIN/OTP/card numbers.",
        "2. Contact Standard Bank Namibia through published contact / branch / IB channels (not chat OTP).",
        "3. In Buffr Sandbox: fault-injection accounts use `error_behavior` only — there is no live fraud desk.",
        "",
        "## 2. Published fraud awareness (crawl)",
        "",
        section_from_files(
            "Long-game scam awareness (news)",
            [SB / "d004__namibia__personal__about-us__news__How-AI-Is-Used-to-Manipulate-Victims-in-Long_E2_80_93Game-Scams.md"],
        ),
        "## 3. How to protect yourself",
        "",
        "### What the bank will never ask for (assistant posture)",
        "",
        "- Full card number (PAN)",
        "- PIN",
        "- OTP",
        "- Password for Internet Banking",
        "",
        "### Protection checklist",
        "",
        "- Use official IB / App / PayPulse entry points from standardbank.com.na",
        "- Enable MyUpdates where published in brochures",
        "- Report suspicious calls immediately via published contact channels",
        "",
        "## 4. Compliance — customer duties (light)",
        "",
        "Keep contact details current. Follow IB / PayPulse T&Cs extracts under Channels/Operations.",
        "",
        "## 5. Credit Risk (light)",
        "",
        "If you cannot keep up with repayments: contact the bank via published channels early. Sandbox loan rows are AIS stubs only.",
        "",
        "## 6. Open gaps",
        "",
        "- No dedicated SBN vishing microsite mirrored here beyond news/awareness pages found in crawl.",
        "- BAN industry vishing guidance may supplement — cite when used.",
        "",
    ]
    write(base / "ba_finance_and_risk_management.md", "\n".join(fr))

    # BUSINESS DEVELOPMENT
    bd = [fm("sb_bian_ba_business_development", "Standard Bank Namibia", "Business Development",
             "Product Management; Channel Management; Marketing", sources)]
    bd += [
        "# Business Development — Standard Bank Namibia",
        "",
        "## Product Management",
        "",
        "### Fee authority and how to use it",
        "",
        "Use embedded 2025 brochures in `ba_products.md`. Poster: Bank Charges 2025.",
        "",
        "### Product Directory",
        "",
        "Personal transactional: Basic Blue, Classic, Achiever, Digi Youth, Pioneer, Senior Transact.",
        "Savings / deposits: Savings, Fixed Deposit (seeded).",
        "Cards / credit: Credit Card brochure; loans as AIS stubs.",
        "Premium: Prestige, Private (brochures; Documented-gap runtimes).",
        "Business: Business Banking brochure.",
        "Wallet: PayPulse (channel; not seeded).",
        "",
        "## Channel Management",
        "",
        "Network / digital facts: see `ba_channels.md` (ways-to-bank + PayPulse extracts).",
        "",
        "## Marketing And Development",
        "",
        section_from_files(
            "Product flyers",
            [
                SB / "d002__static_file__Namibia__Personal__pdfs__2023__Main_Markets_CVP__Flyer_Choose_your_own_path_Classic_Bank_Account_pdf.md",
                SB / "d002__static_file__Namibia__Personal__pdfs__2023__Main_Markets_CVP__Flyer_Choose_your_own_path_Digi_Youth_Account_pdf.md",
            ],
        ),
        "## Example questions",
        "",
        "- What retail accounts does Standard Bank Namibia publish?",
        "- Where is Digi Youth priced?",
        "",
    ]
    write(base / "ba_business_development.md", "\n".join(bd))

    # BUSINESS MANAGEMENT
    bm = [fm("sb_bian_ba_business_management", "Standard Bank Namibia", "Business Management",
             "Corporate Relations; Business Direction", sources)]
    bm += [
        "# Business Management — Standard Bank Namibia",
        "",
        "## Corporate Relations",
        "",
        "### Corporate Profile",
        "",
        "**Brand:** Standard Bank Namibia. **Sandbox org seed:** `standard-bank-na`. Not Standard Bank Group internal TOM.",
        "",
        section_from_files(
            "Results / investor extracts (context only)",
            [
                SB / "SBN_Holdings_Limited_Results_Announcement_December_2024.md",
            ],
            "Use for corporate context. Do not treat as product fee authority.",
        ),
        "## Out of scope for this Business Area",
        "",
        "Board minutes, internal targets, group capital plans.",
        "",
    ]
    write(base / "ba_business_management.md", "\n".join(bm))

    # RESOURCE
    write(
        base / "ba_resource_management.md",
        fm("sb_bian_ba_resource_management", "Standard Bank Namibia", "Resource Management",
           "Human Resources; IT; Facilities", sources)
        + """# Resource Management — Standard Bank Namibia

BIAN Business Area: **Resource Management**.

Workforce, facilities and core IT platforms are **Documented-gap** in Buffr Sandbox. No HR or CMDB runtime.
""",
    )

    # DIGITAL = PayPulse in whatsapp_banking.md filename
    write(
        base / "whatsapp_banking.md",
        fm("sb_paypulse_digital", "Standard Bank Namibia", "Channels",
           "PayPulse; USSD; Mobile Wallet", sources)
        + "\n".join(
            [
                "# PayPulse — Standard Bank Namibia",
                "",
                "## How to start",
                "",
                "1. Dial **\\*140\\*6626#**, or install PayPulse from the App Store / Google Play.",
                "2. A Standard Bank account is **not** required to create the wallet (published bank-accounts / PayPulse copy).",
                "",
                "## Who can use it",
                "",
                "Anyone who completes PayPulse registration per published guides. International constraints: follow PayPulse T&Cs extract in Channels.",
                "",
                "## What you can do",
                "",
                section_from_files(
                    "What PayPulse can do (published PDF extract)",
                    [SB / "d002__static_file__Namibia__Personal__pdfs__2024__July_2024__What_PayPulse_can_do_for_You_pdf.md"],
                ),
                section_from_files(
                    "Step-by-step guide extract",
                    [SB / "d001__static_file__Namibia__Personal__pdfs__PayPulse_Step-By-Step_Guide_pdf.md"],
                ),
                "## Security (published)",
                "",
                "Never share PIN/OTP in chat. Use in-app PIN entry only. Privacy policy extract under Channels.",
                "",
                "## Sandbox posture",
                "",
                "PayPulse is **Documented-gap** as a balance product under `institution_code=SB`. Do not invent wallet ledger behaviour.",
                "",
            ]
        ),
    )

    write(
        base / "README.md",
        """---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
---

# Standard Bank Namibia — BIAN BA pack (self-contained)

Landscape: [../../STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md](../../STANDARD_BANK_NAMIBIA_SERVICE_LANDSCAPE.md).

Curated from `fin-agent-kg/documents/standard_bank_namibia/` 2025 pricing brochures and ways-to-bank / PayPulse crawls. Fee tables are embedded in `ba_products.md`.
""",
    )


# ---------------------------------------------------------------------------
# Nedbank Namibia
# ---------------------------------------------------------------------------

NED = FIN / "nedbank_namibia"
NED_CRAWL = WS / "nedbank_namibia_complete_crawl" / "pages"


def curate_ned() -> None:
    base = INST / "nedbank-namibia" / "bian"
    sources = [
        "fin-agent-kg/documents/nedbank_namibia/",
        "nedbank_namibia_complete_crawl/",
        "LifeCompass/consolidated_banks/Nedbank_Namibia/",
        "apps/synthetic-data-service/src/seed.ts (code NED)",
    ]

    def ned_page(*parts: str) -> Path:
        # prefer fin-agent-kg d001 personal paths
        return NED.joinpath(*parts)

    prod = [fm("ned_bian_ba_products", "Nedbank Namibia", "Products",
               "Current Account; Deposit; Card; Loan", sources)]
    prod += [
        "# Products — Nedbank Namibia",
        "",
        "Self-contained pack. Namibia Silver / Gold / Platinum naming only (no SA Savvy bleed).",
        "",
        "## Fee authority",
        "",
        "Banking Fees 2025 booklet + Basic Banking Fees 2025 + digital pricing PDFs under Site_asset/Booklets. Account pages under personal/bank/accounts.",
        "",
        "## Sandbox seeded catalogue",
        "",
        "| Product | Category | Fidelity |",
        "|---|---|---|",
        "| Silver Pay-as-you-use Account | TRANSACTIONAL | Seeded |",
        "| Gold Bundled Account | TRANSACTIONAL | Seeded |",
        "| Platinum Bundle | TRANSACTIONAL | Seeded |",
        "| Savings Account | SAVINGS | Seeded |",
        "| Gold Combo Account | SAVINGS | Seeded |",
        "| Fixed Deposit | FIXED_DEPOSIT | Seeded |",
        "| Gold Credit Card | CREDIT_CARD | Seeded (AIS stub) |",
        "| Personal Loan | PERSONAL_LOAN | Seeded (AIS stub) |",
        "| Home Loan | HOME_LOAN | Seeded (AIS stub) |",
        "| Nedfleet Vehicle Finance | VEHICLE_FINANCE | Seeded (AIS stub) |",
        "| Foreign Currency Account | FOREX | Seeded (AIS stub) |",
        "| Business Current Account | BUSINESS | Seeded |",
        "| Student Account | YOUTH_STUDENT | Seeded |",
        "| Youth Account | YOUTH_STUDENT | Seeded |",
        "",
        "## Consumer Banking",
        "",
        "### Current Account",
        "",
        "#### Silver Account",
        "",
        read(NED / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__silver-account_html.md")
        if (NED / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__silver-account_html.md").exists()
        else read(NED / "d006__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__silver-account_html.md"),
        "",
        "#### Gold Account",
        "",
        read(NED / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__gold-account_html.md"),
        "",
        "#### Platinum Account",
        "",
        read(NED / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__platinum-account_html.md"),
        "",
        "### Accounts hub",
        "",
        read(NED / "d004__content__nedbank-namibia__desktop__na__en__personal__bank__accounts_html.md"),
        "",
        "### Gold Combo Account",
        "",
        read(NED / "d001__content__nedbank-namibia__desktop__na__en__personal__save-and-invest__gold-combo-account_html.md"),
        "",
        "## Cards",
        "",
        "### Gold Credit Card (retail)",
        "",
        read(NED / "d003__content__nedbank-namibia__desktop__na__en__personal__bank__credit-cards__gold-retail_html.md"),
        "",
        "## Fee booklets (embedded)",
        "",
        section_from_files(
            "Banking Fees 2025",
            [NED / "d002__content__dam__africa__namibia__Site_asset__Booklets__Banking-Fees-2025_pdf.md"],
        ),
        section_from_files(
            "Basic Banking Fees 2025",
            [NED / "d002__content__dam__africa__namibia__Site_asset__Booklets__Basic-Banking-Fees-2025_pdf.md"],
        ),
        section_from_files(
            "Pricing 2024/2025 digital",
            [
                NED / "d002__content__dam__africa__namibia__Site_asset__Booklets__Pricing2024_2025_digital_1_pdf.md",
                NED / "d002__content__dam__africa__namibia__Site_asset__Booklets__Pricing2024_2025_digital_2_pdf.md",
            ],
        ),
        "## Banking fees page",
        "",
        read(NED / "d001__content__nedbank-namibia__desktop__na__en__personal__banking-fees_html.md"),
        "",
        "## Loans and Deposits (sandbox)",
        "",
        "Personal Loan, Home Loan, Nedfleet, Fixed Deposit, FCA: AIS stubs. Origination Documented-gap.",
        "",
        "## Example questions",
        "",
        "- Difference between Silver Pay-as-you-use and Gold Bundled?",
        "- Cash deposit fees for individuals?",
        "- Is MobiMoney seeded?",
        "",
    ]
    write(base / "ba_products.md", "\n".join(prod))

    ch = [fm("ned_bian_ba_channels", "Nedbank Namibia", "Channels",
             "Cross Channel; Channel Specific; Servicing", sources)]
    ch += [
        "# Channels — Nedbank Namibia",
        "",
        "## Channel handoff summary",
        "",
        "| Need | Channel |",
        "|---|---|",
        "| Personal online | secured.nedbank.com.na |",
        "| App | Nedbank Money download links on site |",
        "| Wallet | MobiMoney |",
        "| Cash at grocery | CashOut |",
        "| Call centre | Customer Call Centre (virtual branch framing) |",
        "| Sandbox OB | `/ais` `/pis` `/cof` `/cop` · `NED` |",
        "",
        "## Cross Channel",
        "",
        "### Party Authentication",
        "",
        "Use Personal Online / Corporate Online published logins. Never collect passwords/OTP in assistant chat.",
        "",
        section_from_files(
            "Digital banking",
            [NED / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__digital-banking_html.md"],
        ),
        section_from_files(
            "Mobile banking",
            [NED / "d002__content__nedbank-namibia__desktop__na__en__personal__electronic-banking__electronicbankingoptions__mobile-banking_html.md"],
        ),
        section_from_files(
            "MobiMoney",
            [
                NED / "d002__content__nedbank-namibia__desktop__na__en__personal__bank__nedbank-mobimoney_html.md",
                NED / "d003__content__dam__africa__namibia__documents__MobiMoney-Client-guide_pdf.md",
            ],
        ),
        section_from_files(
            "CashOut",
            [NED / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__CashOut_html.md"],
        ),
        section_from_files(
            "Contact and branch details",
            [NED / "d001__content__nedbank-namibia__desktop__na__en__aboutus__contact-us__contact-and-branch-details_html.md"],
        ),
        "## Example questions",
        "",
        "- How do I register for MobiMoney?",
        "- What is CashOut?",
        "",
        "## GAP list",
        "",
        "- MobiMoney not seeded as balance product.",
        "- PocketPOS / merchant acquiring Documented-gap.",
        "- Agric Banking Bundle Documented-gap in seed.",
        "",
    ]
    write(base / "ba_channels.md", "\n".join(ch))

    cu = [fm("ned_bian_ba_customers", "Nedbank Namibia", "Customers",
             "Sales; Relationship Management; Customer Care", sources)]
    cu += [
        "# Customers — Nedbank Namibia",
        "",
        "## Sales",
        "",
        "### Sales Product Selection",
        "",
        "Silver → Gold → Platinum retail ladder; Student/Youth; Business; Private Wealth (Documented-gap runtime). Product pages embedded in `ba_products.md`.",
        "",
        "## Relationship Management",
        "",
        "| Segment | Desk |",
        "|---|---|",
        "| Retail bundles | Branch / digital / call centre |",
        "| Professional banking | Site family (e.g. medical) Documented-gap runtime |",
        "| Business / Corporate | Corporate Online |",
        "| Private Wealth | Documented-gap |",
        "",
        "## Customer Care",
        "",
        section_from_files(
            "Send us feedback / call me back forms (published)",
            [
                NED / "d001__content__forms__af__nedbank-namibia__Namibia-Send-Us-Feedback_html.md",
                NED / "d001__content__forms__af__nedbank-namibia__CallMeBackNamibia_html.md",
            ],
        ),
        "### Card Case Management",
        "",
        "Lost/stolen: published contact centre / branch / online banking. Replacement fees in Banking Fees 2025 booklet extract in `ba_products.md`.",
        "",
        "## Example questions",
        "",
        "- How do I choose Silver vs Gold?",
        "- How do I send feedback?",
        "",
    ]
    write(base / "ba_customers.md", "\n".join(cu))

    op = [fm("ned_bian_ba_operations", "Nedbank Namibia", "Operations",
             "Clearing And Settlement; Operational Services", sources)]
    op += [
        "# Operations — Nedbank Namibia",
        "",
        "## Rules for this file",
        "",
        "- Quote fee booklets embedded in `ba_products.md`.",
        "- Bundle fee engines are labels in the simulator.",
        "",
        SHARED_OPS_RAILS,
        "## Operational Services",
        "",
        "### Customer Billing",
        "",
        "See Banking Fees 2025 / Basic Banking Fees / digital pricing extracts in `ba_products.md` and MobiMoney client guide send bands in Channels.",
        "",
        section_from_files(
            "Business electronic banking",
            [NED / "d004__content__nedbank-namibia__desktop__na__en__business__transacting__electronic-banking__corporate-payment-system_html.md"],
        ),
        "## GAPs",
        "",
        "- Nedfleet instalment engine Documented-gap.",
        "- MobiMoney ledger Documented-gap.",
        "",
        "## Example questions",
        "",
        "- How does CoP work in the sandbox for NED?",
        "",
    ]
    write(base / "ba_operations.md", "\n".join(op))

    fr = [fm("ned_bian_ba_finance_and_risk_management", "Nedbank Namibia", "Finance And Risk Management",
             "Fraud; Compliance", sources)]
    fr += [
        "# Finance And Risk Management — Nedbank Namibia",
        "",
        "## 1. Fraud emergency",
        "",
        "Stop sharing secrets. Contact Nedbank Namibia via published contact centre / branch. Sandbox: `error_behavior` only.",
        "",
        "## 2. Published fraud awareness",
        "",
        section_from_files(
            "Phishing / smishing / vishing",
            [NED / "d003__content__nedbank-namibia__desktop__na__en__aboutus__legal__fraud-awareness__phishing-smishing-and-vishing_html.md"],
        ),
        section_from_files(
            "Advanced fee fraud",
            [NED / "d003__content__nedbank-namibia__desktop__na__en__aboutus__legal__fraud-awareness__advancedfee_html.md"],
        ),
        "## 3. How to protect yourself",
        "",
        "Never share PIN/OTP/passwords in chat. Use official nedbank.com.na entry points.",
        "",
        "## 4. Compliance light",
        "",
        section_from_files(
            "Privacy notice",
            [NED / "d001__content__dam__africa__namibia__documents__PRIVACY_NOTICE_NAMIBIA_pdf.md"],
        ),
        "## 5. Open gaps",
        "",
        "- Full collections playbooks not mirrored.",
        "",
    ]
    write(base / "ba_finance_and_risk_management.md", "\n".join(fr))

    bd = [fm("ned_bian_ba_business_development", "Nedbank Namibia", "Business Development",
             "Product Management; Channel Management; Marketing", sources)]
    bd += [
        "# Business Development — Nedbank Namibia",
        "",
        "## Product Management",
        "",
        "Directory and fees: `ba_products.md` (Silver/Gold/Platinum, Gold Combo, cards, fee booklets).",
        "",
        "## Channel Management",
        "",
        "Digital / MobiMoney / CashOut / contact: `ba_channels.md`.",
        "",
        "## Marketing And Development",
        "",
        "Prefer Namibia site campaigns only. Reject SA-domain product bleed.",
        "",
        "## Example questions",
        "",
        "- What retail bundles does Nedbank Namibia publish?",
        "",
    ]
    write(base / "ba_business_development.md", "\n".join(bd))

    bm = [fm("ned_bian_ba_business_management", "Nedbank Namibia", "Business Management",
             "Corporate Relations", sources)]
    bm += [
        "# Business Management — Nedbank Namibia",
        "",
        "## Corporate Relations",
        "",
        "### Corporate Profile",
        "",
        "**Brand:** Nedbank Namibia. **Sandbox org seed:** `nedbank-na`.",
        "",
        section_from_files(
            "Vision / values / strategy",
            [NED / "d001__content__nedbank-namibia__desktop__na__en__aboutus__about-nedbank-namibia__vision-values-and-strategy_html.md"],
        ),
        section_from_files(
            "Board of directors (published)",
            [NED / "d001__content__nedbank-namibia__desktop__na__en__aboutus__about-nedbank-namibia__board-of-directors_html.md"],
        ),
        "## Out of scope",
        "",
        "Group SA internal architecture; SA product catalogues.",
        "",
    ]
    write(base / "ba_business_management.md", "\n".join(bm))

    write(
        base / "ba_resource_management.md",
        fm("ned_bian_ba_resource_management", "Nedbank Namibia", "Resource Management",
           "Human Resources; IT", sources)
        + """# Resource Management — Nedbank Namibia

Workforce and IT platforms are Documented-gap in Buffr Sandbox.
""",
    )

    write(
        base / "whatsapp_banking.md",
        fm("ned_mobimoney_digital", "Nedbank Namibia", "Channels",
           "MobiMoney; Mobile Banking; CashOut", sources)
        + "\n".join(
            [
                "# MobiMoney — Nedbank Namibia",
                "",
                "## How to start",
                "",
                "Follow the MobiMoney client guide and site registration flows (extracts below). Sandbox does not host registration.",
                "",
                section_from_files(
                    "MobiMoney client guide",
                    [NED / "d003__content__dam__africa__namibia__documents__MobiMoney-Client-guide_pdf.md"],
                ),
                section_from_files(
                    "MobiMoney page",
                    [NED / "d002__content__nedbank-namibia__desktop__na__en__personal__bank__nedbank-mobimoney_html.md"],
                ),
                "## Security",
                "",
                "No monthly management fee (published guide). Never enter PIN in chat — use official app/USSD prompts only.",
                "",
                "## Sandbox posture",
                "",
                "MobiMoney is **Documented-gap** as a seeded balance product under `institution_code=NED`.",
                "",
            ]
        ),
    )
    write(
        base / "README.md",
        """---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
---

# Nedbank Namibia — BIAN BA pack (self-contained)

Landscape: [../../NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md](../../NEDBANK_NAMIBIA_SERVICE_LANDSCAPE.md).

Embedded account pages + Banking Fees 2025 booklets + MobiMoney guide from fin-agent-kg / complete crawl.
""",
    )


# ---------------------------------------------------------------------------
# NamPost
# ---------------------------------------------------------------------------

NP = FIN / "nampost_namibia"


def curate_nampost() -> None:
    base = INST / "nampost" / "bian"
    sources = [
        "fin-agent-kg/documents/nampost_namibia/",
        "fin-agent-kg/documents/nampost_namibia/rates/",
        "apps/synthetic-data-service/src/seed.ts (code NAMPOST)",
    ]
    prod = [fm("nampost_bian_ba_products", "NamPost", "Products",
               "Current Account; Deposit; Card; G2P", sources)]
    prod += [
        "# Products — NamPost",
        "",
        "Self-contained postal-bank product pack. Mail/courier tariffs are included only where needed for handoff; banking fees are primary.",
        "",
        "## Fee authority",
        "",
        "Financial Services Fees 2025/26 (rates file). Full table embedded below.",
        "",
        "## Sandbox seeded catalogue",
        "",
        "| Product | Category | Fidelity |",
        "|---|---|---|",
        "| SmartCard Savings | TRANSACTIONAL | Seeded |",
        "| Call Account | SAVINGS | Seeded |",
        "| SmartSaver | SAVINGS | Seeded |",
        "| Fixed Deposit | FIXED_DEPOSIT | Seeded |",
        "| Social Grant Disbursement Account | G2P_DISBURSEMENT | Seeded (thin) |",
        "",
        "**Not seeded:** personal/home/vehicle loans, credit cards, forex (no credit-licence posture).",
        "",
        "## Consumer Banking",
        "",
        section_from_files(
            "SmartCard / savings bank products",
            [
                NP / "web_pages/banking_smartcard__savings_bank_products_and_services_smartcards.md",
                NP / "other/banking_smartcard_accounts.md",
                NP / "about/news_banking_visa_smartcard_launch.md",
            ],
        ),
        section_from_files(
            "Digital services / internet banking",
            [
                NP / "other/banking_digital_services.md",
                NP / "web_pages/postal_tariffs__banking_internet_banking_and_mobile_app.md",
                NP / "web_pages/banking_digital__httpsonlinebankingnampostcomna.md",
            ],
        ),
        "## Fee schedule — Financial Services Fees 2025/26 (full embed)",
        "",
        read(NP / "rates/rates_financial_services_fees_2025_2026.md"),
        "",
        "## Postal tariffs (handoff only — Documented-gap for ASPSP pack)",
        "",
        read(NP / "rates/rates_postal_tariffs_domestic_international_2025_2026.md"),
        "",
        "## Example questions",
        "",
        "- SmartCard replacement fee?",
        "- Monthly service fee?",
        "- Is a personal loan seeded for NamPost in sandbox?",
        "",
    ]
    write(base / "ba_products.md", "\n".join(prod))

    ch = [fm("nampost_bian_ba_channels", "NamPost", "Channels",
             "Cross Channel; Channel Specific; Retail Network", sources)]
    ch += [
        "# Channels — NamPost",
        "",
        "## Channel handoff summary",
        "",
        "| Need | Channel |",
        "|---|---|",
        "| App / IB | MyNamPost / online banking (Oct 2024 research) |",
        "| Branch | Post office network |",
        "| Card | SmartCard / VISA contactless |",
        "| Sandbox OB | `/ais` `/pis` `/cof` `/cop` · `NAMPOST` |",
        "",
        section_from_files(
            "Internet banking and mobile app",
            [NP / "web_pages/postal_tariffs__banking_internet_banking_and_mobile_app.md"],
        ),
        section_from_files(
            "SmartCards",
            [NP / "web_pages/postal_tariffs__banking_smartcards.md"],
        ),
        "## Retail Channel Network",
        "",
        "180+ post offices / regional coverage: Documented-gap as graph. See landscape BA 4.",
        "",
        "## Example questions",
        "",
        "- How do I use MyNamPost?",
        "- Where do I replace a SmartCard?",
        "",
        "## GAP list",
        "",
        "- No app runtime in sandbox.",
        "- Card issuance lifecycle Documented-gap (`/card` auth only).",
        "",
    ]
    write(base / "ba_channels.md", "\n".join(ch))

    cu = [fm("nampost_bian_ba_customers", "NamPost", "Customers",
             "Sales; Customer Care", sources)]
    cu += [
        "# Customers — NamPost",
        "",
        "## Sales",
        "",
        "SmartCard transactional, Call/SmartSaver/Fixed, G2P disbursement account category. No credit products in sandbox pack.",
        "",
        "## Customer Care",
        "",
        section_from_files(
            "Contact / whistleblowing forms",
            [NP / "forms/contact_whistleblowing_hotline.md"],
        ),
        "## Example questions",
        "",
        "- Can I get a home loan at NamPost in the sandbox?",
        "",
    ]
    write(base / "ba_customers.md", "\n".join(cu))

    op = [fm("nampost_bian_ba_operations", "NamPost", "Operations",
             "Clearing; Billing", sources)]
    op += [
        "# Operations — NamPost",
        "",
        "## Rules for this file",
        "",
        "- Banking fees: embedded in `ba_products.md`.",
        "- Mail/courier ops: Documented-gap for ASPSP pack.",
        "",
        SHARED_OPS_RAILS,
        "## Operational Services — Customer Billing",
        "",
        "All FS fee lines are in `ba_products.md` (Financial Services Fees 2025/26 full embed).",
        "",
        "## GAPs",
        "",
        "- Postal money orders not simulated.",
        "- G2P MoF grant ops Documented-gap.",
        "",
        "## Example questions",
        "",
        "- POS swipe fee on SmartCard?",
        "",
    ]
    write(base / "ba_operations.md", "\n".join(op))

    # Pull large landscape research into business_development / management for self-containment
    landscape = read(NP / "NAMPOST_SERVICE_LANDSCAPE.md")
    # Cap extremely long landscape — keep first ~12000 words for BD/BM split
    words = landscape.split()
    head = " ".join(words[:8000])
    tail_note = "\n\n<!-- Truncation note: full research landscape remains at fin-agent-kg/documents/nampost_namibia/NAMPOST_SERVICE_LANDSCAPE.md; banking BA pack embeds the opening architecture + fee authority above. -->\n" if len(words) > 8000 else ""

    bd = [fm("nampost_bian_ba_business_development", "NamPost", "Business Development",
             "Product Management; Channel Management", sources)]
    bd += [
        "# Business Development — NamPost",
        "",
        "## Product Management",
        "",
        "See `ba_products.md` for SmartCard/savings/fixed/G2P and full FS fee schedule.",
        "",
        "## Channel Management",
        "",
        "See `ba_channels.md` and retail network notes.",
        "",
        "## Organizational service landscape (research extract)",
        "",
        head,
        tail_note,
        "",
        "## Example questions",
        "",
        "- What financial products does NamPost publish for the savings bank?",
        "",
    ]
    write(base / "ba_business_development.md", "\n".join(bd))

    bm = [fm("nampost_bian_ba_business_management", "NamPost", "Business Management",
             "Corporate Relations", sources)]
    bm += [
        "# Business Management — NamPost",
        "",
        "## Corporate Profile",
        "",
        "**Legal:** Namibia Post Limited. **Sandbox org seed:** `nampost-bank`. Buffr fidelity overrides full SOE runtime claims.",
        "",
        section_from_files(
            "Short landscape (5-page)",
            [NP / "NAMPOST_SERVICE_LANDSCAPE_SHORT_5_PAGE.md"],
        ),
        "## Out of scope",
        "",
        "EXCO runtime; Observation Deck ≠ NamPost GL.",
        "",
    ]
    write(base / "ba_business_management.md", "\n".join(bm))

    fr = [fm("nampost_bian_ba_finance_and_risk_management", "NamPost", "Finance And Risk Management",
             "Fraud; Compliance", sources)]
    fr += [
        "# Finance And Risk Management — NamPost",
        "",
        "## 1. Fraud emergency",
        "",
        "Contact NamPost via published channels / post office. Never share SmartCard PIN in chat. Sandbox: fault-injection only.",
        "",
        "## 2. Supervisors",
        "",
        "BoN (banking/NPS); often CRAN (postal/ICT). Whistleblowing form extract under Customers.",
        "",
        "## 3. Protection checklist",
        "",
        "- Official MyNamPost / post office only",
        "- No PIN/OTP in chat",
        "",
        "## 4. Open gaps",
        "",
        "- Dedicated fraud microsite depth limited in curated subset.",
        "",
    ]
    write(base / "ba_finance_and_risk_management.md", "\n".join(fr))

    write(
        base / "ba_resource_management.md",
        fm("nampost_bian_ba_resource_management", "NamPost", "Resource Management",
           "Human Resources; IT", sources)
        + """# Resource Management — NamPost

Project Sky / workforce / facilities: Documented-gap in Buffr Sandbox.
""",
    )
    write(
        base / "whatsapp_banking.md",
        fm("nampost_mynampost_digital", "NamPost", "Channels",
           "MyNamPost; eBranch; Project Sky", sources)
        + "\n".join(
            [
                "# MyNamPost digital banking — NamPost",
                "",
                "## How to start",
                "",
                "Use published MyNamPost / online banking entry points (Oct 2024 research framing). Sandbox does not host the app.",
                "",
                section_from_files(
                    "Internet banking and mobile app pages",
                    [
                        NP / "web_pages/postal_tariffs__banking_internet_banking_and_mobile_app.md",
                        NP / "web_pages/banking_digital__httpsonlinebankingnampostcomna.md",
                        NP / "other/banking_digital_services.md",
                    ],
                ),
                "## Security",
                "",
                "Never share PIN/OTP in chat.",
                "",
                "## Sandbox posture",
                "",
                "MyNamPost is Documented-gap as a runtime. AIS/PIS/CoF/CoP Live for `NAMPOST`.",
                "",
            ]
        ),
    )
    write(
        base / "README.md",
        """---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
---

# NamPost — BIAN BA pack (self-contained)

Landscape: [../../NAMPOST_SERVICE_LANDSCAPE.md](../../NAMPOST_SERVICE_LANDSCAPE.md).

FS fee schedule + SmartCard/digital pages + research landscape extract embedded.
""",
    )


# ---------------------------------------------------------------------------
# FNB Namibia
# ---------------------------------------------------------------------------

FNB = FIN / "fnb_namibia"


def curate_fnb() -> None:
    base = INST / "fnb-namibia" / "bian"
    sources = [
        "fin-agent-kg/documents/fnb_namibia/",
        "LifeCompass/consolidated_banks/FNB_Namibia/",
        "apps/synthetic-data-service/src/seed.ts (code FNB)",
    ]
    # Retail guide is huge — embed fully for self-containment (user asked no skips)
    retail = read(FNB / "d001__FNB_Pricing_Retail_Guide_July_2025.md")
    business = read(FNB / "d001__FNB_Business_Pricing_Guide_July_2025.md")

    prod = [fm("fnb_bian_ba_products", "FNB Namibia", "Products",
               "Current Account; Deposit; Card; Loan", sources)]
    prod += [
        "# Products — FNB Namibia",
        "",
        "Self-contained. Fee authority: Retail Pricing Guide July 2025 and Business Pricing Guide July 2025 (full embeds below).",
        "",
        "## Sandbox seeded catalogue",
        "",
        "| Product | Category | Fidelity |",
        "|---|---|---|",
        "| CardWise Zero Basic Bank Account | TRANSACTIONAL | Seeded |",
        "| Gold Cheque Account | TRANSACTIONAL | Seeded |",
        "| Premier Cheque Account | TRANSACTIONAL | Seeded |",
        "| DigiPlus Account | TRANSACTIONAL | Seeded |",
        "| BankWise Account | TRANSACTIONAL | Seeded |",
        "| Savings Account | SAVINGS | Seeded |",
        "| Tax-Free Savings Account | SAVINGS | Seeded |",
        "| Fixed Deposit Account | FIXED_DEPOSIT | Seeded |",
        "| Gold Credit Card | CREDIT_CARD | Seeded (AIS stub) |",
        "| Platinum Credit Card | CREDIT_CARD | Seeded (AIS stub) |",
        "| Personal Loan | PERSONAL_LOAN | Seeded (AIS stub) |",
        "| Home Loan | HOME_LOAN | Seeded (AIS stub) |",
        "| EasyBond | HOME_LOAN | Seeded (AIS stub) |",
        "| Vehicle and Asset Finance | VEHICLE_FINANCE | Seeded (AIS stub) |",
        "| Global Account | FOREX | Seeded (AIS stub) |",
        "| BusinessWise Account | BUSINESS | Seeded |",
        "| Future Account | YOUTH_STUDENT | Seeded |",
        "",
        "eWallet: Documented-gap as balance product (channel facts in digital file).",
        "",
        "## Consumer Banking — product pages",
        "",
        section_from_files("CardWise", [FNB / "d001__transactional-banking__cardWise_html.md"]),
        section_from_files("DigiPlus", [FNB / "d001__transactional-banking__digiplus_html.md"]),
        "## Cards",
        "",
        section_from_files("Gold credit card", [FNB / "d002__credit-cards__gold_html.md"]),
        section_from_files("Platinum credit card", [FNB / "d002__credit-cards__platinum_html.md"]),
        "## Fee authority — Retail Pricing Guide July 2025 (full embed)",
        "",
        retail,
        "",
        "## Fee authority — Business Pricing Guide July 2025 (full embed)",
        "",
        business,
        "",
        "## Example questions",
        "",
        "- Is CardWise monthly fee zero?",
        "- eWallet send fees?",
        "- DigiPlus vs Gold Cheque?",
        "",
    ]
    write(base / "ba_products.md", "\n".join(prod))

    ch = [fm("fnb_bian_ba_channels", "FNB Namibia", "Channels",
             "Cross Channel; Channel Specific", sources)]
    ch += [
        "# Channels — FNB Namibia",
        "",
        "## Channel handoff summary",
        "",
        "| Need | Channel |",
        "|---|---|",
        "| App / Online / Cellphone | Ways to bank |",
        "| Wallet | eWallet |",
        "| Sandbox OB | `/ais` `/pis` `/cof` `/cop` · `FNB` |",
        "",
        section_from_files(
            "Ways to bank — for me",
            [
                FNB / "d001__ways-to-bank__for-me__index_html.md",
                FNB / "d001__ways-to-bank__for-me__banking_html.md",
                FNB / "d001__ways-to-bank__for-me__AlternativeChannels_html.md",
                FNB / "d001__ways-to-bank__for-me__contactlessCard__index_html.md",
            ],
        ),
        section_from_files(
            "Ways to bank — business",
            [FNB / "d001__ways-to-bank__for-my-business__index_html.md"],
        ),
        section_from_files(
            "eWallet",
            [
                FNB / "d001__eWallet__index_html.md",
                FNB / "d001__for-my-business__eWallet-bulk-payments__index_html.md",
            ],
        ),
        "## Example questions",
        "",
        "- How do I send an eWallet?",
        "- What alternative channels exist?",
        "",
        "## GAP list",
        "",
        "- eWallet not seeded as balance product.",
        "- App sessions not simulated.",
        "",
    ]
    write(base / "ba_channels.md", "\n".join(ch))

    cu = [fm("fnb_bian_ba_customers", "FNB Namibia", "Customers",
             "Sales; Customer Care", sources)]
    cu += [
        "# Customers — FNB Namibia",
        "",
        "## Sales",
        "",
        "CardWise / BankWise → DigiPlus → Gold/Premier cheque → Future (youth) → BusinessWise. Details in product pages + Retail Guide in `ba_products.md`.",
        "",
        "## Customer Care",
        "",
        "Lost card / fraud: use published FNB Namibia contact channels. Never OTP/PIN in chat. Replacement/fee lines in Retail Guide embed.",
        "",
        "## Example questions",
        "",
        "- Who qualifies for CardWise?",
        "",
    ]
    write(base / "ba_customers.md", "\n".join(cu))

    op = [fm("fnb_bian_ba_operations", "FNB Namibia", "Operations",
             "Clearing; Billing", sources)]
    op += [
        "# Operations — FNB Namibia",
        "",
        "## Rules for this file",
        "",
        "- Quote Retail/Business guides embedded in `ba_products.md`.",
        "",
        SHARED_OPS_RAILS,
        section_from_files(
            "Rates — cheque / savings / lending (published pages)",
            [
                FNB / "d001__rates-pricing__chequeAccounts_html.md",
                FNB / "d001__rates-pricing__savingsAccounts_html.md",
                FNB / "d001__rates-pricing__lendingRates_html.md",
                FNB / "d001__rates-pricing__transmissionAccounts_html.md",
            ],
        ),
        "## GAPs",
        "",
        "- Loan amortization Documented-gap.",
        "- eWallet ledger Documented-gap.",
        "",
        "## Example questions",
        "",
        "- Cardless ATM fee from the guide?",
        "",
    ]
    write(base / "ba_operations.md", "\n".join(op))

    fr = [fm("fnb_bian_ba_finance_and_risk_management", "FNB Namibia", "Finance And Risk Management",
             "Fraud; Compliance", sources)]
    fr += [
        "# Finance And Risk Management — FNB Namibia",
        "",
        "## 1. Fraud emergency",
        "",
        "Stop sharing secrets. Contact FNB Namibia via published channels. Sandbox: `error_behavior` only.",
        "",
        "## 2. Protection checklist",
        "",
        "- Official fnbnamibia.com.na only",
        "- No PIN/OTP/PAN in chat",
        "- Use app/online banking security features as published",
        "",
        "## 3. Credit risk (light)",
        "",
        "Early contact if repayment stress. Loan rows are AIS stubs in sandbox.",
        "",
        "## 4. Open gaps",
        "",
        "- Dedicated fraud FAQ depth depends on crawl subset; expand when more pages curated.",
        "",
    ]
    write(base / "ba_finance_and_risk_management.md", "\n".join(fr))

    bd = [fm("fnb_bian_ba_business_development", "FNB Namibia", "Business Development",
             "Product Management; Channel Management", sources)]
    bd += [
        "# Business Development — FNB Namibia",
        "",
        "## Product Management",
        "",
        "Full Retail + Business pricing guides and product pages live in `ba_products.md`.",
        "",
        "## Channel Management",
        "",
        "Ways to bank + eWallet in `ba_channels.md`.",
        "",
        "## Example questions",
        "",
        "- What is CardWise?",
        "",
    ]
    write(base / "ba_business_development.md", "\n".join(bd))

    bm = [fm("fnb_bian_ba_business_management", "FNB Namibia", "Business Management",
             "Corporate Relations", sources)]
    bm += [
        "# Business Management — FNB Namibia",
        "",
        "## Corporate Profile",
        "",
        "**Brand:** First National Bank Namibia (FirstRand Namibia). **Sandbox org seed:** `fnb-na`.",
        "",
        section_from_files(
            "Integrated / society reports (context)",
            [FNB / "FNB_2024.md"],
        ),
        "## Out of scope",
        "",
        "Group internal TOM; SA product bleed.",
        "",
    ]
    write(base / "ba_business_management.md", "\n".join(bm))

    write(
        base / "ba_resource_management.md",
        fm("fnb_bian_ba_resource_management", "FNB Namibia", "Resource Management",
           "Human Resources; IT", sources)
        + """# Resource Management — FNB Namibia

App/core platforms and workforce: Documented-gap in Buffr Sandbox.
""",
    )
    write(
        base / "whatsapp_banking.md",
        fm("fnb_ewallet_digital", "FNB Namibia", "Channels",
           "eWallet; FNB App; Cellphone Banking", sources)
        + "\n".join(
            [
                "# eWallet — FNB Namibia",
                "",
                "## How to start",
                "",
                "Use published eWallet flows on fnbnamibia.com.na (extract below). Sandbox does not host eWallet ledger.",
                "",
                section_from_files(
                    "eWallet page (full extract)",
                    [FNB / "d001__eWallet__index_html.md"],
                ),
                "## Security",
                "",
                "Send to the correct number; reversal fee published on page (see extract). Never share PIN in chat.",
                "",
                "## Sandbox posture",
                "",
                "eWallet is Documented-gap as a seeded balance product under `institution_code=FNB`.",
                "",
            ]
        ),
    )
    write(
        base / "README.md",
        """---
status: reference
owner: Product owner
last_reviewed: 2026-11-09
---

# FNB Namibia — BIAN BA pack (self-contained)

Landscape: [../../FNB_NAMIBIA_SERVICE_LANDSCAPE.md](../../FNB_NAMIBIA_SERVICE_LANDSCAPE.md).

Retail + Business Pricing Guides July 2025 fully embedded in `ba_products.md`; eWallet + ways-to-bank in channels/digital.
""",
    )


def main() -> None:
    curate_sb()
    curate_ned()
    curate_nampost()
    curate_fnb()
    print("CURATE_SELF_CONTAINED_OK")


if __name__ == "__main__":
    main()
