#!/usr/bin/env python3
"""Institution corpus ingest contract: normalise and check `docs/institutions/<slug>/source_consumed/`.

The contract is the Bank Windhoek ingest pack's (ported from the retired upstream `bw-corpus-ingest`,
`scripts/build_full_corpus.py`, DEC-25) and is written out in `docs/institutions/INGEST_CONTRACT.md`:
fourteen front-matter keys, a fixed tier list, text-only bodies (no URLs, links, mailto or .pdf/.aspx paths)
for every embedded document, at least 200 body characters, and a 2025 vintage floor read from the filename.

  python3 scripts/institution_corpus.py --check        validate every bank, write <slug>/source_consumed/MANIFEST.json, exit 1 on any error
  python3 scripts/institution_corpus.py --normalize    bring every in-scope file into the contract (idempotent), then check
  python3 scripts/institution_corpus.py --self-test    unit checks plus a mutation proof of every gate

Out of scope (audit or noise, never ingested): triage_demote/, exclude/, reject/, README.md, MANIFEST.md.
"""
from __future__ import annotations

import hashlib
import html
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
INSTITUTIONS = ROOT / "docs" / "institutions"

KEYS = [
    "doc_id", "tier", "audience", "topic_code", "bian_business_area", "bian_service_domain", "handoff",
    "surface_id", "source_note", "crawled_at", "currency_code", "legal_basis", "chunk_hint", "embed",
]
TIERS = {
    "tier_a_digital_channels", "tier_a_fraud_security", "tier_a_fees_legal", "tier_a_products",
    "tier_a_business_cib", "tier_b_consumer_education", "tier_b_news_promo",
}
FORBIDDEN = re.compile(r"https?://|www\.|\]\([^)]*\)|\.pdf\b|\.aspx\b|mailto:|\]\(", re.I)
OUT_OF_SCOPE_DIRS = {"triage_demote", "exclude", "reject"}
OUT_OF_SCOPE_FILES = {"README.md", "MANIFEST.md"}
CHUNK_HINT = "heading; FAQ Q+A together; tables whole; 300-500 tokens"
MIN_BODY = 200
YEAR_FLOOR = 2025

# Per-bank code and handoff, each read from the bank's own published documents in this corpus.
BANKS = {
    "bank-windhoek": ("bw", "Contact Centre 061 299 1200 or nearest branch"),
    "fnb-namibia": ("fnb", "FNB Contact Centre 061 299 2222 or nearest branch"),
    "nedbank-namibia": ("ned", "Nedbank Contact Centre 061 295 2222 or nearest branch"),
    "standard-bank-namibia": ("sbn", "Nearest Standard Bank branch; lost or stolen cards and suspected fraud 061 294 2136 (24 hours)"),
    "nampost": ("nampost", "Nearest Post Office; NamPost head office 061 201 9311"),
}

# ---------------------------------------------------------------- parsing

def split_front_matter(text: str) -> tuple[list[str], str]:
    """Front-matter lines (without the fences) and the body. No front matter gives ([], text)."""
    m = re.match(r"---\n(.*?)\n---\n?", text, re.S)
    if not m:
        return [], text
    return m.group(1).splitlines(), text[m.end():]

def parse_meta(lines: list[str]) -> dict:
    """Flat key: value pairs; list items (`  - x`) collect under the last key."""
    meta: dict = {}
    last = None
    for line in lines:
        if re.match(r"^\s+-\s", line) and last:
            meta.setdefault(last, [])
            if isinstance(meta[last], list):
                meta[last].append(line.split("-", 1)[1].strip())
            continue
        if ":" in line and not line.startswith(" "):
            k, v = line.split(":", 1)
            last = k.strip()
            v = v.strip().strip('"')
            meta[last] = v if v else []
    return meta

def is_embedded(meta: dict) -> bool:
    return str(meta.get("embed", "true")).lower() != "false"

def vintage_years(name: str) -> set[int]:
    # SharePoint %20 arrives as a literal "20" before a word ("nov202023"): drop it before reading years.
    n = re.sub(r"20(?=[A-Za-z_])", " ", name)
    n = re.sub(r"(?<=[A-Za-z])20(?=20[12]\d)", " ", n)  # "nov202023" is "nov%202023"
    return {int(y) for y in re.findall(r"(?<!\d)(20[12]\d)(?!\d)", n)}

def is_stale(name: str) -> bool:
    years = vintage_years(name)
    return bool(years) and max(years) < YEAR_FLOOR

def in_scope(path: Path) -> bool:
    rel = path.relative_to(INSTITUTIONS)
    return (
        path.suffix == ".md"
        and path.name not in OUT_OF_SCOPE_FILES
        and not any(part in OUT_OF_SCOPE_DIRS for part in rel.parts)
    )

# ---------------------------------------------------------------- checking

def check_file(path: Path, text: str | None = None) -> tuple[dict, list[str]]:
    """Manifest row and the contract errors for one file."""
    text = text if text is not None else path.read_text(encoding="utf-8", errors="replace")
    lines, body = split_front_matter(text)
    meta = parse_meta(lines)
    errors = []
    missing = [k for k in KEYS if k not in meta or meta[k] in ("", [])]
    if missing:
        errors.append(f"missing keys {missing}")
    embed = is_embedded(meta)
    if embed:
        if meta.get("tier") not in TIERS:
            errors.append(f"tier not allowed: {meta.get('tier')}")
        hit = FORBIDDEN.search(body)
        if hit:
            errors.append(f"forbidden token in body: {hit.group(0)[:20]}")
        if len(body.strip()) < MIN_BODY:
            errors.append(f"body under {MIN_BODY} characters")
        if is_stale(path.name):
            errors.append(f"vintage before {YEAR_FLOOR} but embedded")
    data = text.encode("utf-8")
    row = {
        "file": str(path.relative_to(INSTITUTIONS)),
        "doc_id": meta.get("doc_id"),
        "tier": meta.get("tier"),
        "audience": meta.get("audience"),
        "topic_code": meta.get("topic_code"),
        "bian_service_domain": meta.get("bian_service_domain"),
        "bytes": len(data),
        "body_chars": len(body.strip()),
        "sha256": hashlib.sha256(data).hexdigest(),
        "embed": embed,
    }
    return row, errors

def check_bank(slug: str, write: bool = True) -> list[str]:
    base = INSTITUTIONS / slug / "source_consumed"
    rows, errors, ids = [], [], {}
    for path in sorted(p for p in base.rglob("*.md") if in_scope(p)):
        row, errs = check_file(path)
        rows.append(row)
        errors += [f"{row['file']}: {e}" for e in errs]
        if row["doc_id"]:
            if row["doc_id"] in ids:
                errors.append(f"{row['file']}: duplicate doc_id {row['doc_id']} (also {ids[row['doc_id']]})")
            ids[row["doc_id"]] = row["file"]
    if write:
        counts: dict = {}
        for r in rows:
            counts[r["tier"] or "?"] = counts.get(r["tier"] or "?", 0) + 1
        manifest = {
            "pack": f"{slug}-corpus",
            "contract": "docs/institutions/INGEST_CONTRACT.md",
            "year_floor": YEAR_FLOOR,
            "currency_code": "NAD",
            "text_only": True,
            "embedding_model": "nomic-embed-text",
            "embedding_dimensions": 768,
            "chunk_tokens": "300-500",
            "overlap_tokens": 50,
            "document_count": len(rows),
            "embed_count": sum(1 for r in rows if r["embed"]),
            "tier_counts": dict(sorted(counts.items())),
            "documents": rows,
            "errors": errors,
        }
        (base / "MANIFEST.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    return errors

# ---------------------------------------------------------------- normalising

REGULATOR = re.compile(r"(?i)(act\d{4}|_act_|_act\b|determination|regulations?\b|guidelines?\b|bop_category|exchange_control|financial_institutions|postal_financial|framework)")
FORM = re.compile(r"(?i)(application_?form|_form\b|form_index|formsdo|\bform\d|declaration_form|mandate_form)")
NOTICE = re.compile(r"(?i)(cookie|privacy|paia|popi|legal_?notice|disclaimer)")
CAMPAIGN = re.compile(r"(?i)(campaign|giveaway|competition|promo|festive)")
# Only campaign terms and draws are time-limited; a product FAQ that mentions a campaign stays (for example Cash at Till).
CAMPAIGN_TERMS = re.compile(r"(?i)(giveaway|competition|festive|campaign.*(terms|tsandcs|tscs|conditions)|(terms|tsandcs|tscs).*campaign)")
WALLET = re.compile(r"(?i)(ewallet|e_wallet|paypulse|mobimoney|easywallet|wallet)")
FRAUD = re.compile(r"(?i)(fraud|scam|phish|security|safe(ly|ty)?_banking)")

def classify(folder: str, name: str) -> dict:
    """Ingest classification: the filename decides first (as in the Bank Windhoek rules); the folder is the fallback."""
    n = name.lower()
    c = {
        "audience": "personal", "tier": "tier_a_products", "topic_code": "products_personal",
        "bian_business_area": "Sales & Service", "bian_service_domain": "Accounts",
    }
    fees = dict(tier="tier_a_fees_legal", topic_code="fees_legal", bian_business_area="Reference Data", bian_service_domain="Product Management")
    if re.search(r"fee|pricing|tariff|charges", n):
        c.update(fees)
    elif FRAUD.search(n):
        c.update(tier="tier_a_fraud_security", topic_code="fraud_security", bian_business_area="Risk & Compliance", bian_service_domain="Fraud and Security")
    elif WALLET.search(n):
        c.update(tier="tier_a_digital_channels", topic_code="payments_ops", bian_business_area="Operations & Execution", bian_service_domain="Wallet Management")
    elif re.search(r"forex|cross_?border|international|swift", n):
        c.update(tier="tier_a_digital_channels", topic_code="payments_ops", bian_business_area="Operations & Execution", bian_service_domain="Cross-Border Payment Initiation")
    elif re.search(r"loan|borrow|overdraft|mortgage|home_?finance|credit_?(card|facility)|vehicle_?finance", n):
        c.update(bian_service_domain="Consumer Loan")
    elif re.search(r"card|visa|mastercard|contactless", n):
        c.update(bian_service_domain="Card Management")
    elif re.search(r"save|savings|deposit|notice|invest|fixed|unit_?trust", n):
        c.update(topic_code="deposits_notice", bian_business_area="Operations & Execution", bian_service_domain="Notice Management; Deposit Withdrawal")
    elif re.search(r"insur|funeral|life_?cover|assurance", n):
        c.update(tier="tier_b_consumer_education", topic_code="consumer_education", bian_service_domain="Insurance Product Guidance")
    elif re.search(r"app\b|_app|mobile|cellphone|online|internet|ussd|atm|digital|ibank|banking_app", n):
        c.update(tier="tier_a_digital_channels", topic_code="digital_channels", bian_service_domain="Channel Management")
    elif re.search(r"terms|conditions|_tcs|tsandcs|tscs|code_of_banking|agreement", n):
        c.update(fees)
    elif CAMPAIGN.search(n) or "news" in n:
        c.update(tier="tier_b_news_promo", topic_code="news_promo", bian_service_domain="Marketing Communications")
    elif folder in ("pricing", "fees_poster"):
        c.update(fees)
    elif folder == "channels":
        c.update(tier="tier_a_digital_channels", topic_code="digital_channels", bian_service_domain="Channel Management")
    elif folder == "terms":
        c.update(fees)
    if folder in ("regulatory", "research"):
        c.update(tier="tier_b_consumer_education", topic_code="regulatory_reference", bian_business_area="Risk & Compliance", bian_service_domain="Regulatory Compliance")
    # Audience overrides the product topic only (fees, fraud and channels keep theirs, as in the Bank Windhoek pack).
    if re.search(r"corporate|cib|institutional|treasury", n):
        c["audience"] = "corporate"
        if c["topic_code"].startswith("products"):
            c.update(tier="tier_a_business_cib", topic_code="products_corporate", bian_service_domain="Corporate Banking")
    elif re.search(r"business|commercial|sme|enterprise|merchant", n):
        c["audience"] = "business"
        if c["topic_code"].startswith("products"):
            c.update(tier="tier_a_business_cib", topic_code="products_business", bian_service_domain="Business Banking")
    return c

def embed_decision(folder: str, name: str, body: str) -> tuple[bool, str]:
    """Whether a document is embedded for retrieval, and why not when it is not (recorded as embed_reason)."""
    if FORM.search(name):
        return False, "blank form or application: no rules to retrieve"
    if NOTICE.search(name):
        return False, "privacy, cookie or legal notice: no product rules"
    if CAMPAIGN_TERMS.search(name):
        return False, "time-limited campaign terms"
    if folder in ("regulatory", "research") or REGULATOR.search(name):
        return False, "regulator or statute text: legal basis lives in configuration, not in the retrieval corpus"
    if is_stale(name):
        return False, f"vintage before {YEAR_FLOOR} by filename"
    if len(body.strip()) < MIN_BODY:
        return False, f"body under {MIN_BODY} characters"
    return True, ""

def scrub(text: str) -> str:
    """Text-only body: links keep their words, URLs, mailto and file extensions go, document-conversion noise goes."""
    text = text.replace("<!-- image -->", "")
    text = html.unescape(text)
    text = re.sub(r"!\[[^\]]*\]\([^)]*\)", "", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"\]\([^)]*\)", "", text)
    text = re.sub(r"\]\(", "", text)
    text = re.sub(r"https?://\S*|www\.\S+|mailto:\S*", "", text)
    text = re.sub(r"\.pdf\b|\.aspx\b", "", text, flags=re.I)
    text = re.sub(r"[ \t]+\n", "\n", text)
    text = re.sub(r"\n{3,}", "\n\n", text)
    return text.strip() + "\n"

def title_of(body: str, name: str) -> str:
    for line in body.splitlines():
        t = line.strip().lstrip("#").strip()
        if t and not t.startswith(("|", "<!--", "---")) and len(t) > 3:
            return t[:120]
    return name.rsplit(".", 1)[0].replace("_", " ")

def first_added(path: Path) -> str | None:
    """Date the file entered the repository, when git knows it."""
    try:
        out = subprocess.run(
            ["git", "log", "--diff-filter=A", "--follow", "--format=%as", "--", str(path)],
            cwd=ROOT, capture_output=True, text=True, timeout=20,
        ).stdout.split()
        return out[-1] if out else None
    except Exception:
        return None

def render(meta: dict, order: list[str]) -> str:
    out = ["---"]
    for k in order:
        if k not in meta:
            continue
        v = meta[k]
        if isinstance(v, list):
            out.append(f"{k}:")
            out += [f"  - {item}" for item in v]
        else:
            s = str(v).replace("\n", " ").strip()
            if (":" in s or s.startswith(("*", "&", "!", "[", "{", "#", "'", '"'))) and not s.startswith('"'):
                s = '"' + s.replace('"', "'") + '"'
            out.append(f"{k}: {s}")
    out.append("---")
    return "\n".join(out) + "\n"

def normalize_file(path: Path, slug: str, used_ids: set[str]) -> bool:
    """Rewrite one file into the contract. Returns True when the file changed. Existing classification is kept."""
    code, handoff = BANKS[slug]
    text = path.read_text(encoding="utf-8", errors="replace")
    lines, body = split_front_matter(text)
    meta = parse_meta(lines)
    folder = path.relative_to(INSTITUTIONS / slug / "source_consumed").parts[0] if path.parent.name != "source_consumed" else "root"
    name = path.name
    clean = scrub(body)
    cls = classify(folder, name)
    for k, v in cls.items():
        meta.setdefault(k, v)
    if not meta.get("doc_id"):
        base = re.sub(r"[^a-z0-9]+", "_", f"{code}_{folder}_{name.rsplit('.', 1)[0]}".lower()).strip("_")[:90]
        doc_id, i = base, 2
        while doc_id in used_ids:
            doc_id, i = f"{base}_{i}", i + 1
        meta["doc_id"] = doc_id
    used_ids.add(meta["doc_id"])
    meta.setdefault("handoff", handoff)
    if not meta.get("surface_id"):
        meta["surface_id"] = ["surface.knowledge_answer"]
    meta.setdefault("source_note", f"{title_of(clean, name)} (extract consumed into the sandbox corpus)")
    if not meta.get("crawled_at"):
        meta["crawled_at"] = first_added(path) or str(meta.get("last_reviewed") or "unknown")
    meta.setdefault("currency_code", "NAD")
    meta.setdefault("legal_basis", "ETA_4_2019")
    meta.setdefault("chunk_hint", CHUNK_HINT)
    if "embed" not in meta:
        embed, reason = embed_decision(folder, name, clean)
        meta["embed"] = "true" if embed else "false"
        if reason:
            meta["embed_reason"] = reason
    elif is_embedded(meta) and is_stale(name):
        meta["embed"], meta["embed_reason"] = "false", f"vintage before {YEAR_FLOOR} by filename"
    meta["embed"] = "true" if is_embedded(meta) else "false"
    order = ["status", "owner", "last_reviewed", "supersedes", "superseded_by"] + KEYS + ["embed_reason"]
    order += [k for k in meta if k not in order]
    new = render(meta, order) + clean
    if new != text:
        path.write_text(new, encoding="utf-8")
        return True
    return False

def normalize_bank(slug: str) -> int:
    base = INSTITUTIONS / slug / "source_consumed"
    files = sorted(p for p in base.rglob("*.md") if in_scope(p))
    used = set()
    for p in files:
        meta = parse_meta(split_front_matter(p.read_text(encoding="utf-8", errors="replace"))[0])
        if meta.get("doc_id"):
            used.add(meta["doc_id"])
    changed = 0
    for p in files:
        meta = parse_meta(split_front_matter(p.read_text(encoding="utf-8", errors="replace"))[0])
        if meta.get("doc_id"):
            used.discard(meta["doc_id"])
        changed += normalize_file(p, slug, used)
    return changed

# ---------------------------------------------------------------- self-test

def main(argv: list[str]) -> int:
    if "--self-test" in argv:
        from institution_corpus_selftest import self_test
        self_test()
        return 0
    if "--normalize" in argv:
        for slug in BANKS:
            print(f"normalized {slug}: {normalize_bank(slug)} file(s) changed")
    total = 0
    for slug in BANKS:
        errs = check_bank(slug)
        total += len(errs)
        manifest = json.loads((INSTITUTIONS / slug / "source_consumed" / "MANIFEST.json").read_text())
        print(f"{slug}: {manifest['document_count']} documents, {manifest['embed_count']} embedded, {len(errs)} error(s)")
        for e in errs[:8]:
            print("  ", e)
    if total:
        print(f"FAIL: {total} contract error(s)")
        return 1
    print("ASSERT_OK")
    return 0

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
