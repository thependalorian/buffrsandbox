#!/usr/bin/env python3
"""Verify the curated BIAN packs in Buffr Sandbox.

Bank Windhoek is canon (owner decision 2026-11-09) and mirrors nothing. Non-BW
packs are hand-curated under docs/institutions/<slug>/bian/ and are never
overwritten by this script. Run:

  python3 scripts/gen_institution_bian_packs.py

Exit: BIAN_MIRROR_OK
"""

from __future__ import annotations

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INST = ROOT / "docs" / "institutions"
EXPECTED = [
    "ba_business_development.md",
    "ba_business_management.md",
    "ba_channels.md",
    "ba_customers.md",
    "ba_finance_and_risk_management.md",
    "ba_operations.md",
    "ba_products.md",
    "ba_resource_management.md",
    "whatsapp_banking.md",
]


def assert_other_packs() -> None:
    """Every non-BW host pack must have the full nine-file set."""
    slugs = [
        "standard-bank-namibia",
        "nedbank-namibia",
        "nampost",
        "fnb-namibia",
    ]
    missing: list[str] = []
    for slug in slugs:
        base = INST / slug / "bian"
        for name in EXPECTED:
            if not (base / name).exists():
                missing.append(f"{slug}/bian/{name}")
    if missing:
        raise SystemExit(
            "CURATED_PACK_INCOMPLETE missing=\n" + "\n".join(missing)
        )
    print(f"CURATED_PACKS_OK slugs={len(slugs)} files_each={len(EXPECTED)}")


def main() -> None:
    assert_other_packs()
    print("BIAN_MIRROR_OK")


if __name__ == "__main__":
    main()
