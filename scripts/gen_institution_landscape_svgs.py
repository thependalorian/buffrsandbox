#!/usr/bin/env python3
"""Regenerate Buffr Sandbox institution BIAN landscape SVGs.

Source of truth for panel copy is the institution markdown under
docs/institutions/. This script only redraws the visual companion figures.
"""
from __future__ import annotations

import html
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "docs" / "institutions" / "figures"

BG = "#f5f7fb"
INK = "#0a0a0a"
MUTE = "#5c6570"
BLUE = "#1a63e6"
WHITE = "#ffffff"
BORDER = "#dce1e8"
LIVE = "#1b7a4e"
SEEDED = "#1a63e6"
GAP = "#9a6b00"
CARD = "#ffffff"


def esc(s: str) -> str:
    return html.escape(s, quote=True)


def fidelity_bar(x: int, y: int, mode: str) -> str:
    color = {"live": LIVE, "seeded": SEEDED, "gap": GAP, "mixed": BLUE}[mode]
    label = {
        "live": "LIVE API",
        "seeded": "SEEDED",
        "gap": "DOCUMENTED-GAP",
        "mixed": "PARTIAL",
    }[mode]
    return (
        f'<rect x="{x}" y="{y}" width="7" height="220" rx="2" fill="{color}"/>\n'
        f'<text x="{x + 22}" y="{y + 56}" font-family="Source Sans 3, Segoe UI, sans-serif" '
        f'font-size="10" font-weight="600" fill="{color}" letter-spacing="0.04em">{label}</text>'
    )


def panel(
    x: int,
    y: int,
    w: int,
    h: int,
    title_lines: list[str],
    mode: str,
    domains: list[str],
    surfaces: list[str],
) -> str:
    bar = fidelity_bar(x, y, mode)
    ty = y + 32
    titles = "".join(
        f'<text x="{x + 22}" y="{ty + i * 20}" font-family="Source Sans 3, Segoe UI, sans-serif" '
        f'font-size="15" font-weight="700" fill="{INK}">{esc(line)}</text>\n'
        for i, line in enumerate(title_lines)
    )
    dy = ty + len(title_lines) * 20 + 28
    body = (
        f'<text x="{x + 22}" y="{dy}" font-family="Source Sans 3, Segoe UI, sans-serif" '
        f'font-size="10" font-weight="700" fill="{MUTE}">DOMAINS</text>\n'
    )
    for i, d in enumerate(domains[:3]):
        body += (
            f'<text x="{x + 22}" y="{dy + 18 + i * 16}" '
            f'font-family="Source Sans 3, Segoe UI, sans-serif" font-size="12" '
            f'fill="{INK}">{esc(d)}</text>\n'
        )
    sy = dy + 18 + min(len(domains), 3) * 16 + 18
    body += (
        f'<text x="{x + 22}" y="{sy}" font-family="Source Sans 3, Segoe UI, sans-serif" '
        f'font-size="10" font-weight="700" fill="{MUTE}">SANDBOX</text>\n'
    )
    for i, s in enumerate(surfaces[:3]):
        body += (
            f'<text x="{x + 22}" y="{sy + 18 + i * 16}" '
            f'font-family="Source Sans 3, Segoe UI, sans-serif" font-size="12" '
            f'fill="{INK}">{esc(s)}</text>\n'
        )
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{CARD}" '
        f'stroke="{BORDER}" stroke-width="1.5"/>\n{bar}\n{titles}{body}'
    )


def legend(x: int, y: int) -> str:
    items = [(LIVE, "Live API"), (SEEDED, "Seeded data"), (GAP, "Documented-gap")]
    parts: list[str] = []
    for i, (c, lab) in enumerate(items):
        parts.append(f'<rect x="{x}" y="{y + i * 22}" width="14" height="14" fill="{c}"/>')
        parts.append(
            f'<text x="{x + 22}" y="{y + 12 + i * 22}" '
            f'font-family="Source Sans 3, Segoe UI, sans-serif" font-size="11" '
            f'fill="{INK}">{lab}</text>'
        )
    return "\n".join(parts)


def hub(cx: int, cy: int, title: str, subtitle: str) -> str:
    return (
        f'<rect x="{cx - 250}" y="{cy - 40}" width="500" height="80" rx="10" fill="{BLUE}"/>\n'
        f'<text x="{cx}" y="{cy - 8}" text-anchor="middle" '
        f'font-family="Libre Baskerville, Georgia, serif" font-size="20" font-weight="700" '
        f'fill="{WHITE}">{esc(title)}</text>\n'
        f'<text x="{cx}" y="{cy + 18}" text-anchor="middle" '
        f'font-family="Source Sans 3, Segoe UI, sans-serif" font-size="12" fill="#e8f0ff">'
        f'{esc(subtitle)}</text>\n'
        f'<line x1="{cx}" y1="{cy + 40}" x2="{cx}" y2="{cy + 66}" stroke="{BLUE}" stroke-width="2.5"/>'
    )


def bank_svg(
    code: str,
    name: str,
    panels: list[dict],
    footer_lines: list[str],
    accent_note: str,
) -> str:
    width, height = 1280, 920
    panel_w, panel_h = 380, 220
    gap = 24
    top_y = 220
    bot_y = 470
    xs_top = [48, 48 + panel_w + gap, 48 + 2 * (panel_w + gap)]
    xs_bot = [int(48 + (panel_w + gap) / 2), int(48 + (panel_w + gap) / 2 + panel_w + gap)]
    coords = [(xs_top[i], top_y) for i in range(3)] + [(xs_bot[i], bot_y) for i in range(2)]
    hub_y = 130
    cx = 640
    spokes = "\n".join(
        f'<line x1="{cx}" y1="{hub_y + 66}" x2="{px + panel_w / 2}" y2="{py}" '
        f'stroke="{BORDER}" stroke-width="1.5"/>'
        for (px, py) in coords
    )
    panel_svg = "\n".join(
        panel(int(x), int(y), panel_w, panel_h, p["title"], p["mode"], p["domains"], p["surfaces"])
        for (x, y), p in zip(coords, panels)
    )
    foot = "\n".join(
        f'<text x="68" y="{780 + i * 22}" font-family="Source Sans 3, Segoe UI, sans-serif" '
        f'font-size="12" fill="{INK if i == 0 else MUTE}">{esc(line)}</text>'
        for i, line in enumerate(footer_lines)
    )
    return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-label="{esc(name)} BIAN service landscape for Buffr Sandbox">
<rect width="{width}" height="{height}" fill="{BG}"/>
<text x="48" y="40" font-family="Source Sans 3, Segoe UI, sans-serif" font-size="24" font-weight="700" fill="{INK}">{esc(name)} · BIAN service landscape</text>
<text x="48" y="64" font-family="Source Sans 3, Segoe UI, sans-serif" font-size="13" fill="{MUTE}">Buffr Sandbox institution map · code {esc(code)} · not the bank's internal architecture</text>
<text x="48" y="84" font-family="Source Sans 3, Segoe UI, sans-serif" font-size="12" fill="{MUTE}">{esc(accent_note)}</text>
{legend(48, 108)}
{hub(cx, hub_y, "Buffr Sandbox", f"mock ASPSP pack · {code}")}
{spokes}
{panel_svg}
<rect x="48" y="720" width="1184" height="160" rx="8" fill="{WHITE}" stroke="{BORDER}"/>
<text x="68" y="752" font-family="Source Sans 3, Segoe UI, sans-serif" font-size="14" font-weight="700" fill="{INK}">Sandbox path</text>
{foot}
</svg>
'''


BANKS: dict[str, dict] = {
    "bank-windhoek-service-landscape.svg": {
        "code": "BW",
        "name": "Bank Windhoek",
        "accent_note": (
            "Real product names (Selekt, EasySave, Vibe, Solo). "
            "BIAN domains are not separate runtimes."
        ),
        "panels": [
            {
                "title": ["Reference &", "Party Data"],
                "mode": "seeded",
                "domains": ["Retail · agri · SME parties", "Synthetic customers"],
                "surfaces": ["Seed customers", "institution_code=BW"],
            },
            {
                "title": ["Sales &", "Service"],
                "mode": "gap",
                "domains": ["EasyWallet", "Agri Current / Agri-Selekt", "Fuel Debit"],
                "surfaces": ["Documented-gap", "Not seeded balances"],
            },
            {
                "title": ["Operations &", "Execution"],
                "mode": "live",
                "domains": [
                    "Current · deposits · cards",
                    "Loans · VAF · forex labels",
                    "Payment order · CoF · CoP",
                ],
                "surfaces": ["AIS product pack", "/pis → Namclear or IPS", "/cof · /cop"],
            },
            {
                "title": ["Risk &", "Compliance"],
                "mode": "mixed",
                "domains": ["Fault / fraud simulation", "Credit / BoN reporting"],
                "surfaces": ["error_behavior", "Reporting not simulated"],
            },
            {
                "title": ["Business", "Support"],
                "mode": "gap",
                "domains": ["Local ops"],
                "surfaces": ["Out of scope", "Deck ≠ BW CBS"],
            },
        ],
        "footer": [
            "Shared OB: /ais /pis /cof /cop · Consent /ob · Payments On-us / EnCR / EnDo / INSTANT.",
            "Seeded examples: Ordinary Current, Selekt tiers, EasySave, Vibe, Solo, Call/Notice/Fixed, Credit Card, Personal/Home/VAF labels, CFC, Business Current.",
            "Gaps: Selekt is a label not a fee engine; EasyWallet and agri packs not seeded as accounts; no VAF collateral or home-loan origination.",
        ],
    },
    "standard-bank-namibia-service-landscape.svg": {
        "code": "SB",
        "name": "Standard Bank Namibia",
        "accent_note": (
            "Real product names (Basic Blue, Classic, Achiever, Pioneer, Digi Youth). "
            "Not Standard Bank Group architecture."
        ),
        "panels": [
            {
                "title": ["Reference &", "Party Data"],
                "mode": "seeded",
                "domains": ["Retail · private banking segments", "Synthetic customers"],
                "surfaces": ["Seed customers", "institution_code=SB"],
            },
            {
                "title": ["Sales &", "Service"],
                "mode": "gap",
                "domains": ["Private Banking / Prestige", "PayPulse wallet", "Trade / treasury desks"],
                "surfaces": ["Documented-gap", "No separate runtime"],
            },
            {
                "title": ["Operations &", "Execution"],
                "mode": "live",
                "domains": [
                    "Current · savings · fixed",
                    "Cards · loans · VAF · forex",
                    "Payment order · CoF · CoP",
                ],
                "surfaces": ["AIS product pack", "/pis → Namclear or IPS", "/cof · /cop"],
            },
            {
                "title": ["Risk &", "Compliance"],
                "mode": "mixed",
                "domains": ["Fault / fraud simulation", "Group risk reporting"],
                "surfaces": ["error_behavior", "Reporting not simulated"],
            },
            {
                "title": ["Business", "Support"],
                "mode": "gap",
                "domains": ["Group / local ops"],
                "surfaces": ["Out of scope", "Deck ≠ SB CBS"],
            },
        ],
        "footer": [
            "Shared OB: /ais /pis /cof /cop · Consent /ob · Payments On-us / EnCR / EnDo / INSTANT.",
            "Seeded examples: Basic Blue, Classic, Achiever, Savings, Fixed Deposit, Credit Card, Unsecured Loan, Digital Overdraft, Home Loan, VAF, FCA, Business Current, Pioneer, Digi Youth.",
            "Gaps: PayPulse not a balance product; private banking ladder is evidence only; trade/treasury desks not in sandbox.",
        ],
    },
    "nedbank-namibia-service-landscape.svg": {
        "code": "NED",
        "name": "Nedbank Namibia",
        "accent_note": (
            "Namibia-evidenced Silver / Gold / Platinum naming (avoid SA Savvy bleed). "
            "Not Nedbank Group SA architecture."
        ),
        "panels": [
            {
                "title": ["Reference &", "Party Data"],
                "mode": "seeded",
                "domains": ["Retail · business · agric", "Synthetic customers"],
                "surfaces": ["Seed customers", "institution_code=NED"],
            },
            {
                "title": ["Sales &", "Service"],
                "mode": "gap",
                "domains": ["MobiMoney wallet", "PocketPOS / acquiring", "Agric Banking Bundle"],
                "surfaces": ["Documented-gap", "Not seeded balances"],
            },
            {
                "title": ["Operations &", "Execution"],
                "mode": "live",
                "domains": [
                    "Silver · Gold · Platinum",
                    "Nedfleet · deposits · cards",
                    "Payment order · CoF · CoP",
                ],
                "surfaces": ["AIS product pack", "/pis → Namclear or IPS", "/cof · /cop"],
            },
            {
                "title": ["Risk &", "Compliance"],
                "mode": "mixed",
                "domains": ["Fault / fraud simulation", "Regulatory reporting"],
                "surfaces": ["error_behavior", "Reporting not simulated"],
            },
            {
                "title": ["Business", "Support"],
                "mode": "gap",
                "domains": ["Local ops"],
                "surfaces": ["Out of scope", "Deck ≠ Nedbank CBS"],
            },
        ],
        "footer": [
            "Shared OB: /ais /pis /cof /cop · Consent /ob · Payments On-us / EnCR / EnDo / INSTANT.",
            "Seeded examples: Silver Pay-as-you-use, Gold Bundled, Platinum Bundle, Savings, Gold Combo, Fixed Deposit, Gold Credit Card, Personal/Home Loan, Nedfleet, FCA, Business Current, Student/Youth.",
            "Gaps: MobiMoney and PocketPOS not seeded; Agric Bundle documented only; no SA product bleed in seed names.",
        ],
    },
    "nampost-service-landscape.svg": {
        "code": "NAMPOST",
        "name": "NamPost",
        "accent_note": (
            "Postal bank pack under BoN. Mail, courier, retail network and most agency "
            "services are Documented-gap — not a full SOE runtime."
        ),
        "panels": [
            {
                "title": ["Financial Services", "& Banking"],
                "mode": "mixed",
                "domains": [
                    "SmartCard · call · fixed",
                    "G2P disbursement account",
                    "OB AIS/PIS/CoF/CoP",
                ],
                "surfaces": ["Seeded FS products", "/ais /pis /cof /cop", "No credit/loan/forex seed"],
            },
            {
                "title": ["Mail &", "Logistics"],
                "mode": "gap",
                "domains": [
                    "Domestic / international mail",
                    "Courier · fleet · cold chain",
                    "Postal infra · customs",
                ],
                "surfaces": ["Documented-gap", "Not simulated"],
            },
            {
                "title": ["Digital &", "Third-Party"],
                "mode": "mixed",
                "domains": [
                    "Hybrid mail · bill pay",
                    "Social grant distribution",
                    "Agency / e-products",
                ],
                "surfaces": [
                    "G2P category seeded",
                    "MoF ops not simulated",
                    "Most DT Documented-gap",
                ],
            },
            {
                "title": ["Retail Channel", "Network"],
                "mode": "gap",
                "domains": ["Post offices / branches", "Regional coverage"],
                "surfaces": ["Documented-gap", "No branch runtime"],
            },
            {
                "title": ["Business Support", "& Governance"],
                "mode": "gap",
                "domains": ["EXCO · BoN reporting", "Internal governance"],
                "surfaces": ["Documented-gap", "Observation Deck ≠ NamPost GL"],
            },
        ],
        "footer": [
            "Postal-bank seed: SmartCard Savings, Call Account, SmartSaver, Fixed Deposit, Social Grant Disbursement Account.",
            "Explicitly not seeded: personal loan, home loan, vehicle finance, credit card, forex, business credit (no credit-licence posture).",
            "Supervisors in sludge: BoN (banking/NPS); often CRAN (postal Chapter VII / MoU) via application_regulators.",
        ],
    },
    "fnb-namibia-service-landscape.svg": {
        "code": "FNB",
        "name": "FNB Namibia",
        "accent_note": (
            "Real product names (CardWise, DigiPlus, Gold/Premier cheque, eWallet evidence). "
            "Not FNB internal architecture."
        ),
        "panels": [
            {
                "title": ["Reference &", "Party Data"],
                "mode": "seeded",
                "domains": ["Retail · business · youth", "Synthetic customers"],
                "surfaces": ["Seed customers", "institution_code=FNB"],
            },
            {
                "title": ["Sales &", "Service"],
                "mode": "gap",
                "domains": ["Branch / eBranch", "eWallet", "Loan origination"],
                "surfaces": ["Documented-gap", "eWallet not seeded"],
            },
            {
                "title": ["Operations &", "Execution"],
                "mode": "live",
                "domains": [
                    "CardWise · DigiPlus · cheque",
                    "Cards · loans · EasyBond · VAF",
                    "Payment order · CoF · CoP",
                ],
                "surfaces": ["AIS product pack", "/pis → Namclear or IPS", "/cof · /cop"],
            },
            {
                "title": ["Risk &", "Compliance"],
                "mode": "mixed",
                "domains": ["Fault / fraud simulation", "Regulatory reporting"],
                "surfaces": ["error_behavior", "Reporting not simulated"],
            },
            {
                "title": ["Business", "Support"],
                "mode": "gap",
                "domains": ["Finance · HR · IT"],
                "surfaces": ["Out of scope", "Deck ≠ FNB CBS"],
            },
        ],
        "footer": [
            "Shared OB: /ais /pis /cof /cop · Consent /ob · Payments On-us / EnCR / EnDo / INSTANT.",
            "Seeded examples: CardWise Zero, Gold/Premier Cheque, DigiPlus, BankWise, Savings, Tax-Free, Fixed, Gold/Platinum cards, Personal/Home/EasyBond, VAF, Global, BusinessWise, Future.",
            "Gaps: eWallet not a seeded balance product; fee engines are labels; Retail Pricing Guide July 2025 is fee authority outside the simulator.",
        ],
    },

}
def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for fname, meta in BANKS.items():
        path = OUT / fname
        path.write_text(
            bank_svg(
                meta["code"],
                meta["name"],
                meta["panels"],
                meta["footer"],
                meta["accent_note"],
            ),
            encoding="utf-8",
        )
        print(f"wrote {path.relative_to(ROOT)} bytes={path.stat().st_size}")
    print(f"FIGURES_OK count={len(BANKS)}")


if __name__ == "__main__":
    main()
