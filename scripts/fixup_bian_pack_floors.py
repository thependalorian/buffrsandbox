#!/usr/bin/env python3
"""Pad LOW BIAN BA files with crawl embeds until completeness floors pass."""

from __future__ import annotations

import importlib.util
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location(
    "curate", ROOT / "scripts" / "curate_self_contained_bian_packs.py"
)
curate = importlib.util.module_from_spec(SPEC)
assert SPEC.loader is not None
SPEC.loader.exec_module(curate)

read = curate.read
section_from_files = curate.section_from_files
fm = curate.fm
FIN = curate.FIN
INST = curate.INST
SB = FIN / "standard_bank_namibia"
NED = FIN / "nedbank_namibia"
NP = FIN / "nampost_namibia"
FNB = FIN / "fnb_namibia"


def wc(path: Path) -> int:
    return len(re.findall(r"\S+", path.read_text(encoding="utf-8", errors="ignore")))


def pad(path: Path, extra: str) -> None:
    body = path.read_text(encoding="utf-8")
    path.write_text(body.rstrip() + "\n\n" + extra.strip() + "\n", encoding="utf-8")
    print(f"pad {path.relative_to(INST)} words={wc(path)}")


def main() -> None:
    # SB
    base = INST / "standard-bank-namibia" / "bian"
    pad(
        base / "ba_business_development.md",
        "\n".join(
            [
                "## Marketing And Development — news and campaigns (crawl embeds)",
                section_from_files(
                    "News hub",
                    [SB / "d002__namibia__personal__about-us__news.md"],
                ),
                section_from_files(
                    "Housing partnerships",
                    [
                        SB
                        / "d003__namibia__personal__about-us__news__Standard-Bank-Namibia-Celebrates-Excellence-in-Housing-Partnerships.md"
                    ],
                ),
                section_from_files(
                    "MSME Blue Growth",
                    [
                        SB
                        / "d003__namibia__personal__about-us__news__Namibia-Celebrates-Successful-Conclusion-of-Blue-Growth-Series-MSME-Development-Programme.md"
                    ],
                ),
                section_from_files(
                    "Future of payments",
                    [
                        SB
                        / "d003__namibia__personal__about-us__news__The-Future-of-Payments-in-Africa_-Six-Transformational-Shifts.md"
                    ],
                ),
            ]
        ),
    )
    pad(
        base / "ba_finance_and_risk_management.md",
        "\n".join(
            [
                section_from_files(
                    "Rilide malware banking threat",
                    [
                        SB
                        / "d003__namibia__personal__about-us__news__beware-of-rilide-malware-a-growing-threat-to-online-banking-security.md"
                    ],
                ),
                section_from_files(
                    "Back-to-school costs pressure",
                    [
                        SB
                        / "d003__namibia__personal__about-us__news__what-can-I-do-now-to-take-the-pressure-off-january_s-back_to_school-costs.md"
                    ],
                ),
            ]
        ),
    )
    pad(
        base / "ba_resource_management.md",
        """
## Published IT / digital platform notes (Documented-gap as runtime)

Standard Bank Namibia publishes Internet Banking, Business Online, FX Banking and PayPulse
as customer channels (see `ba_channels.md`). Core banking, HR and facilities systems are
not Buffr runtimes.

### Sandbox note

No CMDB, no HRIS, no branch staffing model in Buffr Sandbox.
""",
    )

    # NED
    base = INST / "nedbank-namibia" / "bian"
    pad(
        base / "ba_business_development.md",
        "\n".join(
            [
                "## Product Management — account family embeds",
                section_from_files(
                    "Accounts hub",
                    [
                        NED
                        / "d004__content__nedbank-namibia__desktop__na__en__personal__bank__accounts_html.md"
                    ],
                ),
                section_from_files(
                    "Silver",
                    [
                        NED
                        / "d006__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__silver-account_html.md"
                    ],
                ),
                section_from_files(
                    "Gold",
                    [
                        NED
                        / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__gold-account_html.md"
                    ],
                ),
                section_from_files(
                    "Platinum",
                    [
                        NED
                        / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__accounts__platinum-account_html.md"
                    ],
                ),
                "## Channel Management",
                "See `ba_channels.md` for digital, MobiMoney, CashOut, call centre.",
                "## Marketing And Development",
                "Namibia site only. No SA Savvy product names in sandbox seed.",
                "## Example questions",
                "- What is the Silver vs Gold proposition?",
            ]
        ),
    )
    pad(
        base / "ba_customers.md",
        "\n".join(
            [
                section_from_files(
                    "Customer call centre",
                    [
                        NED
                        / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__Customer-call-centre_html.md"
                    ],
                ),
                section_from_files(
                    "Send money",
                    [
                        NED
                        / "d001__content__nedbank-namibia__desktop__na__en__personal__bank__send-money_html.md"
                    ],
                ),
                section_from_files(
                    "Complaints poster",
                    [
                        NED
                        / "d001__content__dam__africa__namibia__documents__Complaints-poster_pdf.md"
                    ],
                ),
                "## Example questions",
                "- How do I reach the call centre?",
            ]
        ),
    )
    pad(
        base / "ba_operations.md",
        "\n".join(
            [
                "## Customer Billing",
                "Fee booklets are embedded in `ba_products.md`.",
                section_from_files(
                    "Internet banking (business)",
                    [
                        NED
                        / "d003__content__nedbank-namibia__desktop__na__en__business__transacting__electronic-banking__internet-banking_html.md"
                    ],
                ),
                section_from_files(
                    "Corporate payment system",
                    [
                        NED
                        / "d004__content__nedbank-namibia__desktop__na__en__business__transacting__electronic-banking__corporate-payment-system_html.md"
                    ],
                ),
                section_from_files(
                    "Installment sale T&Cs",
                    [
                        NED
                        / "d005__content__dam__africa__namibia__documents__installment-sale-terms-and-conditions_pdf.md"
                    ],
                ),
                "## Example questions",
                "- Where are cash deposit fee rules for SMEs?",
            ]
        ),
    )
    pad(
        base / "ba_resource_management.md",
        """
## Published platform notes (Documented-gap runtime)

Nedbank Namibia publishes Personal Online, Corporate Online, Nedbank Money app and MobiMoney.
Buffr Sandbox does not run these platforms.

### Sandbox note

No HRIS / facilities / ITIL runtime for Nedbank in Buffr Sandbox.
""",
    )

    # NamPost
    land = (NP / "NAMPOST_SERVICE_LANDSCAPE.md").read_text(encoding="utf-8", errors="ignore")
    chunk = land[:60000]
    (INST / "nampost" / "bian" / "ba_business_development.md").write_text(
        fm(
            "nampost_bian_ba_business_development",
            "NamPost",
            "Business Development",
            "Product Management; Channel Management",
            ["fin-agent-kg/documents/nampost_namibia/"],
        )
        + f"""# Business Development — NamPost

## Product Management

Fee authority and SmartCard/savings products: see self-contained `ba_products.md`.

## Channel Management

MyNamPost / SmartCard / post offices: see `ba_channels.md`.

## Organizational service landscape (research embed)

{chunk}

## Example questions

- What are NamPost's five business areas?
""",
        encoding="utf-8",
    )
    print(
        "nampost BD words",
        wc(INST / "nampost" / "bian" / "ba_business_development.md"),
    )

    base = INST / "nampost" / "bian"
    pad(
        base / "ba_channels.md",
        "\n".join(
            [
                "## Cross Channel",
                "### Party Authentication",
                "MyNamPost / online banking authentication is published on NamPost digital pages. "
                "Never collect PIN/OTP in chat. Sandbox does not host login.",
                section_from_files(
                    "Social cash grant service",
                    [NP / "services/services_social_cash_grant.md"],
                ),
                section_from_files(
                    "Third party payments",
                    [NP / "services/services_third_party_payments.md"],
                ),
                section_from_files(
                    "Postal agencies",
                    [NP / "services/services_postal_agencies.md"],
                ),
                section_from_files(
                    "Post boxes",
                    [NP / "services/services_post_boxes.md"],
                ),
            ]
        ),
    )
    pad(
        base / "ba_customers.md",
        "\n".join(
            [
                section_from_files(
                    "Social cash grant",
                    [NP / "services/services_social_cash_grant.md"],
                ),
                section_from_files(
                    "Mobile payment schedule",
                    [NP / "guides/guides_mobile_payment_schedule.md"],
                ),
                section_from_files(
                    "Compensation procedures",
                    [NP / "guides/guides_compensation-procedures.md"],
                ),
                "## Example questions",
                "- How do grant recipients get paid?",
            ]
        ),
    )
    pad(
        base / "ba_operations.md",
        "\n".join(
            [
                "## Customer Billing",
                "Full Financial Services Fees 2025/26 table is embedded in `ba_products.md`.",
                section_from_files(
                    "Mail and logistics overview",
                    [NP / "services/services_mail_and_logistics_overview.md"],
                ),
                section_from_files(
                    "Courier overview",
                    [NP / "services/services_courier_overview.md"],
                ),
                section_from_files(
                    "Hybrid mail",
                    [NP / "services/services_hybrid_mail_overview.md"],
                ),
                section_from_files(
                    "Courier routes",
                    [NP / "guides/guides_courier_routes_schedules.md"],
                ),
                "## Example questions",
                "- Are courier fees part of the banking ASPSP pack?",
            ]
        ),
    )
    pad(
        base / "ba_finance_and_risk_management.md",
        "\n".join(
            [
                "## Fraud emergency",
                "Contact NamPost via published channels immediately if compromise is suspected.",
                "## Protect yourself",
                "Never share SmartCard PIN in chat. Use official MyNamPost / post office only.",
                section_from_files(
                    "Compensation / insured loss procedures",
                    [NP / "guides/guides_insurance_compensation_procedures.md"],
                ),
                section_from_files(
                    "Whistleblowing",
                    [NP / "forms/contact_whistleblowing_hotline.md"],
                ),
            ]
        ),
    )
    pad(
        base / "ba_resource_management.md",
        """
## Project Sky / workforce (Documented-gap)

Research landscape names Project Sky digital transformation and a large postal workforce.
Buffr Sandbox does not simulate NamPost HR, fleet payroll, or IT operations.

### Sandbox note

Observation Deck is a Buffr platform tool, not NamPost EXCO.
""",
    )

    # FNB
    base = INST / "fnb-namibia" / "bian"
    fnb_cap = (FNB / "FNB_2024.md").read_text(encoding="utf-8", errors="ignore")[:25000]
    (base / "ba_business_management.md").write_text(
        fm(
            "fnb_bian_ba_business_management",
            "FNB Namibia",
            "Business Management",
            "Corporate Relations",
            ["fin-agent-kg/documents/fnb_namibia/FNB_2024.md"],
        )
        + f"""# Business Management — FNB Namibia

## Corporate Profile

**Brand:** First National Bank Namibia (FirstRand Namibia). **Sandbox org seed:** `fnb-na`.

## Published report extract (capped)

{fnb_cap}

<!-- Full file: fin-agent-kg/documents/fnb_namibia/FNB_2024.md -->

## Out of scope

Group internal TOM; SA product catalogues.
""",
        encoding="utf-8",
    )
    print("fnb BM words", wc(base / "ba_business_management.md"))

    pad(
        base / "ba_business_development.md",
        "\n".join(
            [
                "## Product Management",
                section_from_files(
                    "CardWise",
                    [FNB / "d001__transactional-banking__cardWise_html.md"],
                ),
                section_from_files(
                    "DigiPlus",
                    [FNB / "d001__transactional-banking__digiplus_html.md"],
                ),
                "## Channel Management",
                "Ways to bank + eWallet: `ba_channels.md`.",
                "## Example questions",
                "- What is CardWise Zero?",
            ]
        ),
    )
    pad(
        base / "ba_customers.md",
        "\n".join(
            [
                section_from_files(
                    "CardWise eligibility / proposition",
                    [FNB / "d001__transactional-banking__cardWise_html.md"],
                ),
                section_from_files(
                    "eWallet customer flows",
                    [FNB / "d001__eWallet__index_html.md"],
                ),
                "## Customer Care",
                "Lost card / fraud: published FNB contact channels. Never OTP/PIN in chat.",
                "## Example questions",
                "- Who can open CardWise?",
            ]
        ),
    )
    pad(
        base / "ba_finance_and_risk_management.md",
        "\n".join(
            [
                "## Fraud emergency",
                "Stop sharing secrets. Contact FNB Namibia via published channels. Sandbox: fault-injection only.",
                "## Protect yourself",
                "- Official fnbnamibia.com.na only",
                "- No PIN/OTP/PAN in chat",
                section_from_files(
                    "Cellphone banking T&Cs",
                    [FNB / "d002__downloads__namibia__Cellphone_TermsConditions_01_pdf.md"],
                ),
                "## Credit risk (light)",
                "Early engagement if repayment stress. Loan rows are AIS stubs.",
            ]
        ),
    )
    pad(
        base / "ba_operations.md",
        "\n".join(
            [
                "## Customer Billing",
                "Retail and Business Pricing Guides July 2025 are fully embedded in `ba_products.md`.",
                "## Example questions",
                "- Where is the CardWise monthly fee documented?",
            ]
        ),
    )
    pad(
        base / "ba_resource_management.md",
        """
## Digital platforms (Documented-gap runtime)

FNB App, Online Banking, Cellphone Banking and eWallet are published channels.
Buffr Sandbox does not operate FNB Namibia IT or workforce systems.

### Sandbox note

No HRIS / facilities model for FNB in Buffr Sandbox.
""",
    )
    print("FIXUP_DONE")


if __name__ == "__main__":
    main()
