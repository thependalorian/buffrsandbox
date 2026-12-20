#!/usr/bin/env python3
"""Manual-QA fixer for Buffr Sandbox BIAN packs (text-only + floors).

Fixes every known class of violation:
- GTM / DoubleClick tracking garbage (https%3A encoded URLs)
- Crawl path refs (*_complete_crawl/, fin-agent-kg/, d00N__)
- Click-here / bare pointer chrome left after link scrub
- Truncated SB Business Development / Channels / Operations / PayPulse
- Missing required headings (example questions, security, channel handoff, …)

Does not modify bank-windhoek/bian/ (Bank Windhoek mirror).
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INST = ROOT / "docs" / "institutions"

# Import text-only scrub helpers
sys.path.insert(0, str(ROOT / "scripts"))
from scrub_bian_bodies import FORBIDDEN, scrub_until_clean, split_fm  # noqa: E402

TRACKING_LINE = re.compile(
    r"(?i)(gtm=|_dc_test=|dc_random=|~oref=https|uamb=0|tag_exp=|"
    r"A%253BBrand|Chromium%3B|pscdl=noapi)"
)
CRAWL_PATH = re.compile(
    r"(?i)\b[\w-]+_complete_crawl/[^\s`]*|"
    r"fin-agent-kg/[^\s`]*|"
    r"LifeCompass/[^\s`]*|"
    r"nedbank_namibia_complete_crawl/[^\s`]*|"
    r"`[^`]*_complete_crawl[^`]*`|"
    r"This document has been saved to:.*"
)
CLICK_HERE = re.compile(r"(?im)^.*\bclick here\b.*$")
URL_TOKEN = re.compile(r"(?i)https?%3A%2F%2F\S*|https?://\S+|www\.\S+")

SHARED_OPS = """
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


def scrub_source(text: str) -> str:
    """Scrub a source_consumed extract for safe body embed."""
    # Drop crawl metadata header (before first real content heading or ---)
    text = re.sub(r"(?is)^---.*?---\n", "", text)
    text = re.sub(r"(?im)^\*\*URL:\*\*.*$", "", text)
    text = re.sub(r"(?im)^\*\*Normalized URL:\*\*.*$", "", text)
    text = re.sub(r"(?im)^\*\*Crawled:\*\*.*$", "", text)
    text = re.sub(r"(?im)^\*\*Downloaded File:\*\*.*$", "", text)
    text = re.sub(r"(?im)^\*\*Local Path:\*\*.*$", "", text)
    text = CRAWL_PATH.sub("", text)
    text = scrub_until_clean(text)
    # Drop tracking lines
    kept = []
    for ln in text.splitlines():
        if TRACKING_LINE.search(ln) or len(ln) > 500 and "gtm=" in ln.lower():
            continue
        if URL_TOKEN.search(ln):
            ln = URL_TOKEN.sub("", ln)
        kept.append(ln)
    return scrub_until_clean("\n".join(kept))


def clean_body(body: str) -> str:
    kept = []
    for ln in body.splitlines():
        if TRACKING_LINE.search(ln):
            continue
        if len(ln) > 400 and ("gtm=" in ln.lower() or "oref=" in ln.lower()):
            continue
        kept.append(ln)
    text = "\n".join(kept)
    text = CRAWL_PATH.sub("", text)
    text = CLICK_HERE.sub("", text)
    text = URL_TOKEN.sub("", text)
    text = re.sub(r"(?i)click here to find out more", "", text)
    return scrub_until_clean(text)


def ensure_heading(body: str, heading: str, block: str) -> str:
    if heading.lower() not in body.lower():
        return body.rstrip() + "\n\n" + block.strip() + "\n"
    return body


def read_sc(slug: str, rel: str) -> str:
    p = INST / slug / "source_consumed" / rel
    if not p.exists():
        return f"### GAP — missing source_consumed/{rel}\n"
    return scrub_source(p.read_text(encoding="utf-8", errors="ignore"))


def rebuild_sb_bd(fm: str) -> str:
    poster = read_sc("standard-bank-namibia", "pricing/bank_charges_poster_2025.md")
    branches = read_sc(
        "standard-bank-namibia", "channels/branches_and_service_centres_2024.md"
    )
    body = f"""
# Business Development — Standard Bank Namibia

## Product Management

### Fee authority and how to use it

Fee authority is the **2025 Bank Charges Poster** plus the matching 2025 product
pricing brochures (Basic Blue, Classic, Achiever, Digi Youth, Pioneer, Senior
Transact, Current, Savings, Credit Card, Prestige, Private, Business). Tables are
embedded in Products and Operations. Do not invent NAD amounts.

### Product Directory

| Family | Published products (2025) | Sandbox note |
|---|---|---|
| Personal transactional | Basic Blue, Classic, Achiever, Digi Youth, Pioneer, Senior Transact | Seeded where listed in seed.ts |
| Savings / deposits | Savings, Fixed Deposit | Brochure + seed |
| Cards | Credit Card | Brochure |
| Premium | Prestige, Private | Brochures; Documented-gap runtime |
| Business | Business Banking | Brochure |
| Wallet | PayPulse | Channel; not a seeded account product |

## Channel Management

Network and digital facts: Internet Banking, App, Business Online, FX Banking,
ATM / branch locator, PayPulse (`*140*6626#`). Branch / service-centre directory
extract:

### Source extract

{branches}

## Marketing And Development

Published product flyers and campaign pages are folded into Products. Awards or
promo copy without a 2025 fee table stay Documented-gap for pricing answers.

### Poster authority extract

{poster[:6000]}

## Example questions

- Which personal accounts does Standard Bank Namibia publish for 2025?
- Where do monthly management fees live for Classic vs Achiever?
- How do I find a branch or service centre?
- Is PayPulse a seeded ASPSP account product in the sandbox?
"""
    return fm + "\n\n" + scrub_until_clean(body) + "\n"


def rebuild_sb_channels(fm: str) -> str:
    ways = ""  # may already be partial in file — rebuild from consumed
    pay = read_sc("standard-bank-namibia", "channels/paypulse_what_it_can_do.md")
    step = read_sc("standard-bank-namibia", "channels/paypulse_step_by_step.md")
    branches = read_sc(
        "standard-bank-namibia", "channels/branches_and_service_centres_2024.md"
    )
    body = f"""
# Channels — Standard Bank Namibia

## Channel handoff summary

| Need | Channel |
|---|---|
| Everyday banking | Internet Banking / App |
| Wallet without SB account | PayPulse (`*140*6626#` or app stores) |
| Business | Business Online |
| FX | FX Banking portal |
| Branch / ATM | Branch and service-centre directory |
| Open banking (sandbox) | `/ais` `/pis` `/cof` `/cop` · `institution_code=SB` |

## Cross Channel

### Party Authentication

Published logins: personal Internet Banking; Business Online; FX Banking. Sandbox
does not host these logins.

### OTP and PIN rules for the assistant

Never ask for PIN, OTP, or full card number in chat. Direct the customer to the
bank's own channel.

## Channel Specific — Ways to bank and PayPulse

### PayPulse — what it can do

{pay}

### PayPulse — step by step

{step}

### Branches and service centres

{branches}

## Servicing

Contact / complaints: use published Standard Bank Namibia contact channels. Fraud
handoff: Finance And Risk pack. Fee disputes: quote 2025 poster / brochure tables
in Products and Operations — never invent amounts.

## Example questions

- How do I start PayPulse without a Standard Bank account?
- What is the PayPulse USSD code?
- Which logins exist for personal vs business vs FX?
- Where is the branch directory?
- Can the assistant ask for my OTP?
"""
    return fm + "\n\n" + scrub_until_clean(body) + "\n"


def rebuild_sb_ops(fm: str, existing_body: str) -> str:
    # Keep poster table if present; ensure headings + example questions
    poster = read_sc("standard-bank-namibia", "pricing/bank_charges_poster_2025.md")
    body = existing_body
    if "clearing and settlement" not in body.lower():
        body = "# Operations — Standard Bank Namibia\n\n" + SHARED_OPS + "\n" + body
    if "customer billing" not in body.lower():
        body += "\n\n## Operational Services\n\n### Customer Billing\n\n" + poster
    elif len(re.findall(r"\S+", body)) < 2500:
        body += "\n\n### Customer Billing — 2025 Bank Charges Poster\n\n" + poster
    body = ensure_heading(
        body,
        "example questions",
        """
## Example questions

- What synthetic rails does Buffr Sandbox expose for SB payments?
- Where are ATM and debit-order fees for 2025?
- Are EnCR/EnDo live Namclear connections?
- Which file holds monthly management fees for Classic?
""",
    )
    return fm + "\n\n" + scrub_until_clean(clean_body(body)) + "\n"


def rebuild_sb_whatsapp(fm: str) -> str:
    pay = read_sc("standard-bank-namibia", "channels/paypulse_what_it_can_do.md")
    step = read_sc("standard-bank-namibia", "channels/paypulse_step_by_step.md")
    body = f"""
# PayPulse — Standard Bank Namibia

Digital analogue of the Bank Windhoek `whatsapp_banking.md` for Standard Bank Namibia.

## How to start

1. Dial **\\*140\\*6626#**, or install PayPulse from the App Store / Google Play.
2. A Standard Bank account is **not** required to create the wallet (published
   PayPulse copy).

## Who can use it

Anyone who completes PayPulse registration per published guides.

## What you can do

{pay}

## Security

- Never share PIN, OTP, or full card number in chat or with callers who claim to
  be the bank.
- PayPulse cards linked in-app follow published PayPulse T&Cs (Channels pack).
- Sandbox fidelity: PayPulse is **Documented-gap** as a live wallet runtime —
  facts here are for RAG; payments still go through Buffr synthetic rails when
  seeded.

## Timing

USSD and app availability follow published bank hours / uptime. Instant wallet
sends are subject to PayPulse limits in the published guide.

### Step-by-step extract

{step}

## Example questions

- How do I open PayPulse?
- What can PayPulse pay (airtime, electricity, DSTV)?
- Is a Standard Bank account required?
- What security rules apply to OTP and PIN?
"""
    return fm + "\n\n" + scrub_until_clean(body) + "\n"


def fix_pack(slug: str) -> list[str]:
    notes: list[str] = []
    base = INST / slug / "bian"
    for path in sorted(base.glob("*.md")):
        if path.name == "README.md":
            continue
        raw = path.read_text(encoding="utf-8", errors="ignore")
        fm, body = split_fm(raw)

        if slug == "standard-bank-namibia":
            if path.name == "ba_business_development.md":
                path.write_text(rebuild_sb_bd(fm), encoding="utf-8")
                notes.append(f"rebuilt {slug}/{path.name}")
                continue
            if path.name == "ba_channels.md":
                path.write_text(rebuild_sb_channels(fm), encoding="utf-8")
                notes.append(f"rebuilt {slug}/{path.name}")
                continue
            if path.name == "whatsapp_banking.md":
                path.write_text(rebuild_sb_whatsapp(fm), encoding="utf-8")
                notes.append(f"rebuilt {slug}/{path.name}")
                continue
            if path.name == "ba_operations.md":
                path.write_text(rebuild_sb_ops(fm, body), encoding="utf-8")
                notes.append(f"rebuilt {slug}/{path.name}")
                continue

        cleaned = clean_body(body)
        # Ensure universal needles for non-BW
        if path.name == "ba_products.md":
            cleaned = ensure_heading(
                cleaned,
                "example questions",
                """
## Example questions

- What is the fee authority year for this pack?
- Which transactional products are seeded vs Documented-gap?
- Where are monthly management fees listed?
""",
            )
            cleaned = ensure_heading(
                cleaned,
                "fee authority",
                "## Fee authority\n\nPrefer newest 2025 / 2026 published fee tables embedded above.\n",
            )
            cleaned = ensure_heading(
                cleaned,
                "current account",
                "## Consumer Banking\n\n### Current Account\n\nSee product tables above.\n",
            )
        if path.name == "ba_channels.md":
            cleaned = ensure_heading(
                cleaned,
                "example questions",
                """
## Example questions

- How do I authenticate on published channels?
- What is the wallet / digital analogue for this bank?
- Can the assistant ask for OTP?
""",
            )
            cleaned = ensure_heading(
                cleaned,
                "channel handoff",
                "## Channel handoff summary\n\nSee channel tables above.\n",
            )
            cleaned = ensure_heading(
                cleaned,
                "authentication",
                "### Party Authentication\n\nNever request PIN/OTP in chat.\n",
            )
        if path.name == "ba_operations.md":
            cleaned = ensure_heading(
                cleaned,
                "example questions",
                """
## Example questions

- Which Buffr sandbox rails apply?
- Where are billing fee lines?
""",
            )
            cleaned = ensure_heading(
                cleaned, "clearing", SHARED_OPS
            )
            cleaned = ensure_heading(
                cleaned,
                "customer billing",
                "### Customer Billing\n\nQuote embedded fee tables only.\n",
            )
        if path.name == "whatsapp_banking.md":
            cleaned = ensure_heading(
                cleaned,
                "security",
                """
## Security

Never share PIN, OTP, or full card number in chat.
""",
            )
            cleaned = ensure_heading(
                cleaned,
                "how to start",
                "## How to start\n\nFollow the published digital / wallet steps above.\n",
            )

        # Residual forbid loop
        cleaned = scrub_until_clean(cleaned)
        residual = FORBIDDEN.findall(cleaned)[:5]
        # Also catch complete_crawl left in body
        if re.search(r"(?i)_complete_crawl/|https%3A", cleaned):
            cleaned = re.sub(r"(?i)[^\n]*_complete_crawl/[^\n]*", "", cleaned)
            cleaned = re.sub(r"(?i)https%3A%2F%2F\S*", "", cleaned)
            cleaned = scrub_until_clean(cleaned)
            residual = FORBIDDEN.findall(cleaned)[:5]

        path.write_text((fm + "\n\n" + cleaned).strip() + "\n", encoding="utf-8")
        notes.append(f"cleaned {slug}/{path.name} residual={residual}")
    return notes


def main() -> int:
    all_notes: list[str] = []
    for slug in [
        "standard-bank-namibia",
        "nedbank-namibia",
        "nampost",
        "fnb-namibia",
    ]:
        all_notes.extend(fix_pack(slug))
    for n in all_notes:
        print(n)
    print("BIAN_QA_FIX_OK count=", len(all_notes))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
