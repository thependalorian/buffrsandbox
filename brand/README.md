# Brand

## Platform canon (self-contained)

Brand assets for **Buffr Sandbox** — Namibia’s shared digital sandbox infrastructure for
banks, innovators, and supervisors **BoN, NAMFISA, and CRAN**. Marketing must name all three
supervisors with equal narrative weight; exit never implies a licence. Do not use Buffr Host
nude/khaki themes or imply NamPost is the product owner.

**Visual direction (current):** Governed Workbench — light workbench shell, deep ink
`#171D35`, Buffr Blue `#0029D6`, page surface `#F7F6F2`, decorative borders `#E5E7EB`,
soft control/panel radii (~8px / ~12px). Dark embedded-editor panes are a scoped workspace
exception, not the global product theme. Replaces the sharp-2px Refero uplift and the older
`#1a63e6` / `#1e6fff` accents (those hex values are historical only).

**Unbundle / decouple:** Brand copy may say "open banking" as a product surface; engineering
ships unbundled AIS / PISP / CoF / CoP and NPS FMI (Namclear / IPS / NISS / SADC) — do not
imply a single monolith in partner decks. Standing rule: `docs/ARCHITECTURE.md`.

| File | Use |
|---|---|
| `buffr-wordmark.png` | Parent wordmark, dark letters, light surfaces (630×227, transparent). Source `buffr-analytics-brand/logos/buffr-wordmark-new.png`, 2026-11-10. Owner-supplied parent wordmark, Draft per brand document 7.2 |
| `buffr-wordmark-reversed.png` | Same wordmark, white letters, dark surfaces (Ink, Buffr Blue). Source `logos/buffr-wordmark-new-light.png`, 2026-11-10, the file the owner named. Draft per 7.2 |
| `wordmark-on-ink.png`, `wordmark-on-blue-flare.png` | Brand family variants for dark surfaces (source `logos/family/`). Not wired. See the owner choice below |
| `fonts/Outfit.woff2` | Variable Outfit (wght 100 to 900), 31 KB; used only for the product-name text |
| `lockup.css` | Lockup styles and the Outfit `@font-face`; imported by both apps' `globals.css` |
| `tokens.css` | Color, type, spacing tokens, including `--buffr-logo-descriptor` (Stone) and `--buffr-logo-descriptor-on-dark` (Mist) |

Copies are served from `apps/marketing/public/brand/` and `apps/web/public/brand/`. Older `buffr-wordmark*.png` and `lockup-*` files in the brand folder are superseded: never use them. Never recolour, retype, add effects to, or crop the wordmark, and never use the bar alone.

**Logo canon (owner instruction 2026-11-10, marketing lockup updated same day):** the Sandbox logo is the parent wordmark plus the product name as live text. Nothing is baked in: no tagline image, no angle brackets, no second tagline. Component: `BrandLogo` (`packages/ui`) in the console, `BrandLockup` (`apps/marketing/components/marketing/BrandLockup.tsx`) on marketing. Props: `theme` (light default, dark), `height` (header 40, footer 32), optional `href`. The text is the word "Sandbox" in sentence case in the DOM. The wrapping link carries the accessible name, so the image has an empty alt.

**Lockup rule (national workbench marketing, 2026-11-10):** horizontal `[wordmark] Sandbox` — row layout, Outfit 600 on the product name, Stone `#596073` on light and Mist `#C3C9D9` on dark, never without the wordmark. Sandbox is visually subordinate to the wordmark and remains legible. Minimum product-name size 0.875 rem. Minimum wordmark width 80 px (footer 32 px height renders 89 px).

**Owner choice (dark surfaces):** the brand document finds the standard blue bar of the reversed wordmark scores 1.81 on Deep Ink and disappears on Buffr Blue, and supplies `wordmark-on-ink.png` (proposed for approval) and `wordmark-on-blue-flare.png` (selected draft). The wired dark variant is the owner's `buffr-wordmark-reversed.png` as instructed; no current surface uses it (header and footer are light). Before any Ink or Blue surface shows the logo, the owner picks the family variant to use.

**Token roles:** `--buffr-border` (decorative/panel), `--buffr-control-border` (inputs),
`--buffr-focus` (keyboard focus), semantic status soft/border pairs, `--workspace-*` for
IDE panes. Product UI maps these in `apps/web/app/globals.css`; primitives live in
`apps/web/components/ui.tsx` — do not duplicate hex values outside `tokens.css`.

Do not use generated concept-board marks as the production logo.

Do not substitute Buffr Host nude/khaki themes. Do not imply supervisor adoption or endorsement.

Every control boundary (text fields, labelled buttons, tabs) uses the one token `--buffr-control-border` (`#656B7E`, 4.91:1 on Warm White, from the brand document); `--buffr-border` is decorative only. Run `npm run guard:contrast` after any colour token change.

## Marketing image rules

- Product screens are real captures of the console only. Synthetic data is labelled Example. An unbuilt feature is never shown as finished. A view without a capture is a labelled empty frame ("Screenshot to come").
- No photographs on the marketing site (owner decision 2026-11-10): the earlier reference photos came from another product and were removed. Heroes use crops of the owner design comps or a field drawn in code.
- No generated people, glowing brains, floating screens, random 3D, implied customers or partners, screens with personal data, or heavy filters.
- One principal decorative device per view, drawn in code (never a bitmap), strokes 1.5 px. Node meaning: solid blue is data, solid Deep Ink is insight, outline is a decision. The decision line divider is 92 by 10 px in page sections (6 px in interfaces).
- Use only the parent wordmark with the product name as live text. No concept marks, no baked-in tagline, no supervisor marks that imply endorsement.
- Ratios 16:9 and 4:3, exported at 2x, under 300 KB.
- Every image served by `apps/marketing` has a row in `docs/APP_FLOW.md` section 9a (source, date, licence or consent, checked for confidential data).
- Type (decided 2026-11-10): Outfit 600 for headlines, Inter for body and interface, JetBrains Mono for data and code, all self-hosted variable fonts in `brand/fonts`. `scripts/sync-brand-fonts.mjs` copies them to `apps/web/public/brand/fonts` and `apps/marketing/public/brand/fonts` before dev and build; those copies are generated and ignored. No font host appears in any Content-Security-Policy.

**National coat of arms (2026-11-10):** `apps/marketing/public/logos/namibia-coat-of-arms.png` (669 by 736, transparent, background removed from the owner's screenshot). Used for the two ministries (MICT, MoHSS) in the `ministries` logo strip and the About share PDF, always with the acronym and full name beside it. It is the national emblem, not a ministry mark, and shows no endorsement.

**Reference bank marks (2026-11-10):** `bank-windhoek.png` is cropped to the red symbol (the wordmark is removed, 82 by 82). `nedbank.svg` is the official Nedbank N symbol downloaded from nedbank.com.na (`/content/dam/nedbank/icons/resources/logo.svg`), replacing the earlier wordmark-only file. Both stay marks of named organisations and imply no endorsement.

**More marks (2026-11-10):** `bipa.png` is the BIPA linear logo from bipa.na (900 wide, white background, for light cards only) in the `rails` strip beside NamRA. `nampost-symbol.png` is the NamPost circle symbol cropped from `nampost.png`, added to the reference banks strip. Marketing data lives in `apps/marketing/lib/logos.ts`. The About share PDF is the owner's own work and was not rebuilt after these two additions, so its bundle copy `docs/_about-bundle.json` lists them and the owner decides when to regenerate.
