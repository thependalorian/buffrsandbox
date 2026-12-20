#!/usr/bin/env python3
"""Scrub Buffr Sandbox BIAN BA bodies to text-only rules.

Bodies: no URLs, markdown links, mailto, .pdf/.aspx, or crawl/repo path
references. Sources live in frontmatter `source_files` and on disk under
docs/institutions/<slug>/source_consumed/.

Does not modify bank-windhoek/bian/ (Bank Windhoek mirror).
"""

from __future__ import annotations

import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INST = ROOT / "docs" / "institutions"
WS = ROOT.parent.parent
FIN = WS / "fin-agent-kg" / "documents"

# Body forbidden tokens (build_full_corpus.FORBIDDEN) + path/file refs
FORBIDDEN = re.compile(
    r"https?://|www\.|\]\([^)]*\)|\.pdf\b|\.aspx\b|mailto:|\]\(|"
    r"fin-agent-kg/|LifeCompass/|"
    r"(?:nedbank_namibia|standard_bank_namibia|fnb_namibia|nampost)[^\s]*complete_crawl/|"
    r"\w+_complete_crawl/|"
    r"`[^`\n]*\.(?:md|html|txt|pdf)`|"
    r"d00\d__[A-Za-z0-9_%.+-]+|"
    r"Source extract\s*[—-]\s*`|"
    r"<!--.*?-->",
    re.I | re.S,
)

SLUGS = [
    "standard-bank-namibia",
    "nedbank-namibia",
    "nampost",
    "fnb-namibia",
]

ARCHIVE: dict[str, list[tuple[Path, str]]] = {
    "standard-bank-namibia": [
        (
            FIN / "standard_bank_namibia" / "d001__202520Pricing_Bank20Charges20Poster.md",
            "pricing/bank_charges_poster_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12056_SBN_202520Pricing20Brochures_Basic20Blue20Account_WEB.md",
            "pricing/basic_blue_account_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Classic20Account_WEB.md",
            "pricing/classic_account_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Achiever20Banking_WEB.md",
            "pricing/achiever_banking_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Current20Account_WEB.md",
            "pricing/current_account_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Savings20Account_WEB.md",
            "pricing/savings_account_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Credit20Card_WEB.md",
            "pricing/credit_card_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Business20Banking_WEB.md",
            "pricing/business_banking_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Digi20Youth20Account20Banking_WEB.md",
            "pricing/digi_youth_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Pioneer20Account_WEB.md",
            "pricing/pioneer_account_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__10729_SBN_202520Pricing20Brochures_Prestige20Banking_WEB.md",
            "pricing/prestige_banking_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Private20Banking20Account_WEB.md",
            "pricing/private_banking_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__12506_SBN_202520Pricing20Brochures_Senior20Transact_WEB.md",
            "pricing/senior_transact_2025.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d002__static_file__Namibia__Personal__pdfs__2024__July_2024__What_PayPulse_can_do_for_You_pdf.md",
            "channels/paypulse_what_it_can_do.md",
        ),
        (
            FIN
            / "standard_bank_namibia"
            / "d001__static_file__Namibia__Personal__pdfs__PayPulse_Step-By-Step_Guide_pdf.md",
            "channels/paypulse_step_by_step.md",
        ),
        (
            FIN / "standard_bank_namibia" / "d002__2024_Branches_and_Service_Centres.md",
            "channels/branches_and_service_centres_2024.md",
        ),
    ],
    "nedbank-namibia": [
        (
            FIN
            / "nedbank_namibia"
            / "d002__content__dam__africa__namibia__Site_asset__Booklets__Banking-Fees-2025_pdf.md",
            "pricing/banking_fees_2025.md",
        ),
        (
            FIN
            / "nedbank_namibia"
            / "d003__content__dam__africa__namibia__documents__MobiMoney-Client-guide_pdf.md",
            "channels/mobimoney_client_guide.md",
        ),
    ],
    "nampost": [
        (
            FIN / "nampost_namibia" / "rates" / "rates_financial_services_fees_2025_2026.md",
            "pricing/financial_services_fees_2025_2026.md",
        ),
        (
            FIN / "nampost_namibia" / "NAMPOST_SERVICE_LANDSCAPE.md",
            "research/nampost_service_landscape.md",
        ),
    ],
    "fnb-namibia": [
        (
            FIN / "fnb_namibia" / "d001__FNB_Pricing_Retail_Guide_July_2025.md",
            "pricing/retail_pricing_guide_july_2025.md",
        ),
        (
            FIN / "fnb_namibia" / "d001__FNB_Business_Pricing_Guide_July_2025.md",
            "pricing/business_pricing_guide_july_2025.md",
        ),
        (
            FIN / "fnb_namibia" / "d001__eWallet__index_html.md",
            "channels/ewallet.md",
        ),
    ],
}


def split_fm(text: str) -> tuple[str, str]:
    if not text.startswith("---\n"):
        return "", text
    end = text.find("\n---\n", 4)
    if end < 0:
        return "", text
    return text[: end + 5], text[end + 5 :]


def scrub(text: str) -> str:
    """text-only scrub + drop crawl path / Source-extract path labels."""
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
    text = re.sub(r"(?m)^#{1,6}\s*Source extract\s*[—-].*$", "### Source extract", text)
    text = re.sub(r"`[^`\n]*\.(?:md|html|txt|pdf)`", "", text, flags=re.I)
    text = re.sub(
        r"(?i)\b(?:fin-agent-kg|LifeCompass|"
        r"nedbank_namibia_complete_crawl|standard_bank_namibia_complete_crawl|"
        r"fnb_namibia_complete_crawl|nampost_complete_crawl|"
        r"buffr-ai/buffrsandbox/docs)[^\s`]*",
        "",
        text,
    )
    text = re.sub(r"(?i)\w+_complete_crawl/[^\s`]*", "", text)
    text = re.sub(
        r"(?ms)^✅\s*\*\*Binary file successfully downloaded and processed\*\*.*?"
        r"(?:^File information:.*?(?=^\#|\Z))?",
        "",
        text,
    )
    text = re.sub(r"(?m)^This document has been saved to:\s*`[^`]+`\s*$", "", text)
    text = re.sub(r"(?i)\bd00\d__[A-Za-z0-9_%.+-]+", "", text)
    text = re.sub(r"(?i)<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"(?i)searched:\s*`[^`]+`|searched:\s*\S+", "", text)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip()


def scrub_until_clean(text: str, rounds: int = 6) -> str:
    for _ in range(rounds):
        text = scrub(text)
        if not FORBIDDEN.search(text):
            break
    return text


def rewrite_source_files(fm: str, slug: str) -> str:
    entries = ARCHIVE.get(slug, [])
    if not entries:
        return fm
    lines = [f"  - source_consumed/{rel}" for _, rel in entries]
    block = "source_files:\n" + "\n".join(lines)
    if re.search(r"(?m)^source_files:\n(?:  - .*\n)+", fm):
        return re.sub(r"(?m)^source_files:\n(?:  - .*\n)+", block + "\n", fm)
    return fm.replace("\n---", "\n" + block + "\n---", 1)


def archive_sources(slug: str) -> None:
    dest_root = INST / slug / "source_consumed"
    dest_root.mkdir(parents=True, exist_ok=True)
    readme = dest_root / "README.md"
    if not readme.exists():
        readme.write_text(
            f"""# Consumed sources — {slug}

Crawl / brochure extracts moved here after facts were synthesised into `bian/ba_*.md`.

- Do **not** put URLs, `.pdf` paths, or repo paths in BA bodies.
- Cite these files only via frontmatter `source_files`.
- Do not re-copy into `bian/` for ingest.
""",
            encoding="utf-8",
        )
    for src, rel in ARCHIVE.get(slug, []):
        if not src.exists():
            print(f"skip missing {src}")
            continue
        dst = dest_root / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)
        print(f"archived {slug}/source_consumed/{rel}")


def residual(body: str) -> list[str]:
    return FORBIDDEN.findall(body)[:8]


def scrub_pack(slug: str) -> int:
    base = INST / slug / "bian"
    bad = 0
    for path in sorted(base.glob("*.md")):
        if path.name == "README.md":
            continue
        raw = path.read_text(encoding="utf-8", errors="ignore")
        fm, body = split_fm(raw)
        clean = scrub_until_clean(body)
        rem = residual(clean)
        if rem:
            bad += 1
            print(f"RESIDUAL {path.relative_to(INST)} {rem}")
        fm2 = rewrite_source_files(fm, slug) if fm else fm
        path.write_text((fm2 + "\n\n" + clean).strip() + "\n", encoding="utf-8")
        print(f"scrubbed {path.relative_to(INST)}")
    return bad


def main() -> int:
    total_bad = 0
    for slug in SLUGS:
        archive_sources(slug)
        total_bad += scrub_pack(slug)
    if total_bad:
        print("BIAN_SCRUB_FAIL residual_files=", total_bad)
        return 1
    print("BIAN_SCRUB_OK")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
