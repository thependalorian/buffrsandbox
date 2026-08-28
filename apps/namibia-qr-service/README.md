# namibia-qr-service

## Platform canon (self-contained)

Buffr Sandbox **NAMQR domain service**. NAMQR is Namibia’s national interoperable QR payment
standard (**Bank of Namibia** / PSD-9). Channel / USSD-adjacent tests may also assign
**CRAN** under the **BoN↔CRAN MoU (6 Dec 2024)** — same shared Deck and
`application_regulators` model, not a separate product. **NAMFISA** may appear when an
NBFI cohort uses QR/USSD rails (**NAMFISA↔CRAN MoU 27 Nov 2023**). Supervisors have
process only today; this sandbox console ships on Buffr. Exit / QR evidence never
auto-licences.

This service builds minimal static merchant-presented NAMQR TLV payloads (CRC-16/CCITT-FALSE),
optional **Annex I RSA-SHA256 signatures** (`signed: true` on `POST /payloads`), persists to
`namqr_payloads`, runs B7 trust-checks (`POST /trust-checks`), and orchestrates payments
(`POST /transactions` after PASSED trust-check; bank debit via `UPSTREAM_BANK` HTTP only).
Regulatory corpus: `mba-agent/.../namibia_qr_code_standards.md` (NAMQR Code Standards). Full detail:
`docs/innovation-sandbox-extensions.md`. Product console: `apps/web` `/namqr`. Gateway prefix `/namqr`.

**Unbundle / decouple:** NAMQR remains a separate domain service — do not merge into
PIS, Namclear, IPS, or `bank-simulator-service`. Instant payments use `/ips`; NAMQR is
merchant QR presentment. Standing rule: `docs/service-boundaries.md`.

**Not the live BoN national NAMQR operator** — sandbox integration path only.
