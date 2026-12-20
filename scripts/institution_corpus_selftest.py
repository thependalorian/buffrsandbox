#!/usr/bin/env python3
"""Self-test extracted from institution_corpus.py (size split)."""
from institution_corpus import *

def self_test() -> None:
    good_meta = {
        "doc_id": "x_1", "tier": "tier_a_products", "audience": "personal", "topic_code": "products_personal",
        "bian_business_area": "Sales & Service", "bian_service_domain": "Accounts", "handoff": "Branch",
        "surface_id": ["surface.knowledge_answer"], "source_note": "Test", "crawled_at": "2026-12-06",
        "currency_code": "NAD", "legal_basis": "ETA_4_2019", "chunk_hint": CHUNK_HINT, "embed": "true",
    }
    body = "# Savings\n\n" + ("A savings account pays interest monthly. " * 10)
    good = render(good_meta, KEYS) + body
    fake = INSTITUTIONS / "nampost" / "source_consumed" / "products" / "savings_2026.md"
    _, errs = check_file(fake, good)
    assert errs == [], errs
    # Mutation proof: every gate fails on one injected bad case.
    mutations = {
        "missing key": good.replace("handoff: Branch\n", ""),
        "bad tier": good.replace("tier_a_products", "tier_z"),
        "url in body": good + "\nSee https://bank.example/fees\n",
        "markdown link": good + "\n[fees](fees)\n",
        "pdf path": good + "\nFeesAndCharges.pdf\n",
        "small body": render(good_meta, KEYS) + "# Short\n",
    }
    for label, text in mutations.items():
        assert check_file(fake, text)[1], f"mutation not caught: {label}"
    stale_path = INSTITUTIONS / "nampost" / "source_consumed" / "pricing" / "fees_2019_2020.md"
    assert check_file(stale_path, good)[1], "mutation not caught: stale vintage embedded"
    # Scrub keeps the words and drops what the contract forbids.
    s = scrub("Read [the guide](https://x.example/a.pdf) at www.bank.example or FeesCharges.pdf &amp; <!-- image -->ok")
    assert not FORBIDDEN.search(s) and "the guide" in s and "&" in s and "image" not in s, s
    # Vintage reads SharePoint %20 names and dual spans.
    assert is_stale("conflict20of20interests20policy20_20nov202023.md")
    assert not is_stale("fnb_pricing_guide_2024_2025.md") and not is_stale("evergreen_faq.md")
    # Classification follows the folder first.
    assert classify("pricing", "x.md")["tier"] == "tier_a_fees_legal"
    assert classify("channels", "ewallet_faq.md")["bian_service_domain"] == "Wallet Management"
    assert classify("products", "business_cheque_account.md")["topic_code"] == "products_business"
    assert embed_decision("products", "bankinstitutionsact1998.md", body)[0] is False
    assert embed_decision("products", "client_application_form.md", body)[0] is False
    assert embed_decision("terms", "2025faqwithdrawcashattillcampaign.md", body)[0] is True
    assert embed_decision("terms", "13207_sbn_2025cardusagecampaign_termsandconditions.md", body)[0] is False
    assert classify("terms", "contactless_cards_faq.md")["bian_service_domain"] == "Card Management"
    assert classify("terms", "general_terms_and_conditions.md")["tier"] == "tier_a_fees_legal"
    print("ok: institution corpus self-test (8 gates, 7 mutations caught)")

