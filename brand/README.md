# Brand

## Platform canon (self-contained)

Brand assets for **Buffr Sandbox** — Namibia’s shared digital sandbox infrastructure for
banks, fintechs, and supervisors **BoN, NAMFISA, and CRAN** (process without platform
today; Buffr ships **now**). Marketing must name all three supervisors with equal
narrative weight; exit never implies a licence. Do not use Buffr Host nude/khaki themes
or imply NamPost is the product owner.

**Unbundle / decouple:** Brand copy may say "open banking" as a product surface; engineering
ships unbundled AIS / PISP / CoF / CoP and NPS FMI (Namclear / IPS / NISS / SADC) — do not
imply a single monolith in partner decks. Standing rule: `docs/service-boundaries.md`.

| File | Use |
|---|---|
| `logo-buffr-sandbox.png` | Canonical web asset (RGBA, transparent bg, 875×459) |
| `logo-buffr-sandbox.jpeg` | Archive source (opaque) |
| `logo-buffr-sandbox.rgb-bak.png` | Pre-transparency backup |
| `tokens.css` | Color, type, spacing tokens — product + marketing import this file |

**Token extensions (2026-08-28):** `--buffr-info` / `--buffr-info-soft` / `--buffr-info-border`
(callouts), `--buffr-code-bg` / `--buffr-code-fg` (CodeBlock), `--buffr-skeleton` (loading),
`--buffr-overlay` (modals). Product UI maps these in `apps/web/app/globals.css`; primitives
live in `apps/web/components/ui.tsx` — do not duplicate hex values outside `tokens.css`.

Wordmark already includes `< sandbox >` — never render a second tagline under the image.

CSS: use `BrandLogo` with intrinsic aspect `875 / 459` and `object-fit: contain`. Do not force mismatched width/height.

Do not substitute Buffr Host nude/khaki themes.
