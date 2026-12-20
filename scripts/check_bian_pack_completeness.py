#!/usr/bin/env python3
"""Spot-check Buffr Sandbox BIAN BA packs for self-contained completeness.

Baselines: Bank Windhoek pinned word counts (scripts/data/bian-bw-word-counts.json,
refreshed only by `--pin` after an owner-approved edit). Non-BW packs must meet floors in
.claude/skills/buffr-sandbox-bian-institutions/references/completeness.md

Exit 0 + BIAN_COMPLETE_OK when all packs pass.
Modes: (default) check; --pin rewrite the BW pin; --self-test prove pin and check.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INST = ROOT / "docs" / "institutions"
PIN = ROOT / "scripts" / "data" / "bian-bw-word-counts.json"

# text-only body rules (+ crawl path refs). Frontmatter may list source_consumed.
# Cross-refs like ba_products.md are allowed (the mirror does this). Crawl/path backticks are not.
FORBIDDEN_BODY = re.compile(
    r"https?://|www\.|\]\([^)]*\)|\.pdf\b|\.aspx\b|mailto:|\]\(|"
    r"https%3A|"
    r"fin-agent-kg/|LifeCompass/|"
    r"(?:nedbank_namibia|standard_bank_namibia|fnb_namibia|nampost)[^\s]*complete_crawl/|"
    r"\w+_complete_crawl/|"
    r"`(?!ba_[a-z0-9_]+\.md|whatsapp_banking\.md)[^`\n]*\.(?:md|html|txt|pdf)`|"
    r"d00\d__[A-Za-z0-9_%.+-]+",
    re.I,
)

FILES = [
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

# Absolute floors (words) for non-BW self-contained packs
FLOORS = {
    "ba_products.md": 3500,
    "ba_channels.md": 2500,
    "ba_operations.md": 2500,
    "ba_customers.md": 2000,
    "ba_business_development.md": 1500,
    "ba_finance_and_risk_management.md": 1500,
    "ba_business_management.md": 500,
    "whatsapp_banking.md": 250,
    "ba_resource_management.md": 100,
}

# Minimal heading tokens that must appear (case-insensitive) in non-BW files
HEADING_NEEDLES = {
    "ba_products.md": [
        "fee authority",
        "current account",
        "example questions",
    ],
    "ba_channels.md": [
        "channel handoff",
        "authentication",
        "example questions",
    ],
    "ba_customers.md": [
        "sales",
        "customer care",
        "example questions",
    ],
    "ba_operations.md": [
        "clearing",
        "customer billing",
        "example questions",
    ],
    "ba_finance_and_risk_management.md": [
        "fraud",
        "protect",
    ],
    "ba_business_development.md": [
        "product management",
        "channel management",
    ],
    "ba_business_management.md": [
        "corporate",
    ],
    "whatsapp_banking.md": [
        "how to start",
        "security",
    ],
    "ba_resource_management.md": [
        "resource management",
    ],
}

SLUGS = [
    "bank-windhoek",
    "standard-bank-namibia",
    "nedbank-namibia",
    "nampost",
    "fnb-namibia",
]


def words(path: Path) -> int:
    if not path.exists():
        return 0
    return len(re.findall(r"\S+", path.read_text(encoding="utf-8", errors="ignore")))


LOCAL_KEYS = ("status:", "owner:", "last_reviewed:")


def mirror_words(path: Path) -> int:
    """Word count ignoring the three local front-matter keys (status, owner, last_reviewed).

    Any other difference from the pin fails the strict equality in main().
    """
    if not path.exists():
        return 0
    text = path.read_text(encoding="utf-8", errors="ignore")
    if text.startswith("---\n"):
        end = text.find("\n---\n", 4)
        if end >= 0:
            head = [
                ln
                for ln in text[4:end].split("\n")
                if not ln.startswith(LOCAL_KEYS)
            ]
            text = "---\n" + "\n".join(head) + text[end:]
    return len(re.findall(r"\S+", text))


def split_body(text: str) -> str:
    if not text.startswith("---\n"):
        return text
    end = text.find("\n---\n", 4)
    return text[end + 5 :] if end >= 0 else text


def has_needles(path: Path, needles: list[str]) -> list[str]:
    text = path.read_text(encoding="utf-8", errors="ignore").lower()
    return [n for n in needles if n not in text]


def pin(base: Path = INST / "bank-windhoek" / "bian", out: Path = PIN) -> None:
    counts = {n: mirror_words(base / n) for n in FILES}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(
        json.dumps(
            {
                "_comment": "Bank Windhoek BIAN canon word counts. Owner decision George Nekwaya 2026-11-09: the sandbox pack is canon. Rewrite only with --pin after an approved edit.",
                "files": counts,
            },
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )


def self_test() -> int:
    import tempfile

    with tempfile.TemporaryDirectory() as d:
        base, out = Path(d), Path(d) / "pin.json"
        for n in FILES:
            (base / n).write_text("---\nstatus: x\n---\none two three\n", encoding="utf-8")
        pin(base, out)
        pinned = json.loads(out.read_text())["files"]
        assert set(pinned) == set(FILES) and all(v == 5 for v in pinned.values()), pinned
        (base / FILES[0]).write_text("---\nstatus: y\n---\none two three four\n", encoding="utf-8")
        assert mirror_words(base / FILES[0]) == 6 != pinned[FILES[0]]
    print("BIAN_PIN_SELFTEST_OK")
    return 0


def main() -> int:
    pinned = json.loads(PIN.read_text(encoding="utf-8"))["files"]
    failures: list[str] = []
    print("file                                    source   pack  floor status")
    for slug in SLUGS:
        print(f"--- {slug}")
        base = INST / slug / "bian"
        for name in FILES:
            j = pinned.get(name, 0)
            n = words(base / name)
            if slug == "bank-windhoek":
                n = mirror_words(base / name)
                ok = n == j and (base / name).exists()
                status = "PASS" if ok else "FAIL_MIRROR"
                if not ok:
                    failures.append(f"{slug}/{name} words={n} pinned={j}")
                print(f"  {name:40} {j:5} {n:5} {'=':>5} {status}")
                continue
            floor = FLOORS[name]
            missing = has_needles(base / name, HEADING_NEEDLES[name]) if n else list(
                HEADING_NEEDLES[name]
            )
            raw = (base / name).read_text(encoding="utf-8", errors="ignore") if n else ""
            body = split_body(raw)
            pointer_heavy = (
                body.lower().count("see ") + body.lower().count("documented-gap")
            ) > 12 and body.count("|") < 8
            forbid = FORBIDDEN_BODY.findall(body)[:3]
            status = "PASS"
            if n < floor:
                status = "LOW"
                failures.append(f"{slug}/{name} words={n} floor={floor}")
            if missing:
                status = "MISSING_HEADING" if status == "PASS" else status + "+HEAD"
                failures.append(f"{slug}/{name} missing_needles={missing}")
            if pointer_heavy:
                status = "POINTER_HEAVY" if status == "PASS" else status + "+PTR"
                failures.append(f"{slug}/{name} pointer_heavy")
            if forbid:
                status = "FORBIDDEN" if status == "PASS" else status + "+FORBID"
                failures.append(f"{slug}/{name} forbidden={forbid}")
            print(f"  {name:40} {j:5} {n:5} {floor:5} {status}")

    if failures:
        print("BIAN_COMPLETE_FAIL count=", len(failures))
        for f in failures:
            print(" ", f)
        return 1
    print("BIAN_COMPLETE_OK")
    return 0


if __name__ == "__main__":
    if "--pin" in sys.argv:
        pin()
        print(f"pinned {PIN.relative_to(ROOT)}")
        sys.exit(0)
    sys.exit(self_test() if "--self-test" in sys.argv else main())
