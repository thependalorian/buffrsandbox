"use client";

import { useMemo, useState } from "react";
import { create as createQrCode } from "qrcode";
import { useApi } from "../lib/api";
import { Tabs } from "./ui";

/**
 * Renders Namibia's national e-ID / National Identity Card as a SYNTHETIC
 * SPECIMEN artifact for a regulator/fintech evaluating the platform's DPI
 * identity layer (digital-id-service, docs/DATABASE.md: id_verification_requests).
 *
 * Framing decision (docs/DESIGN_SYSTEM.md Section 1.1/1.3/1.7): this is a
 * console (apps/web) surface, so the page chrome around this
 * component (Modal, Panel, Callout, Button) stays console's light,
 * border-forward register -- no --hq-* tokens anywhere in this file. The
 * card FACE itself is a deliberate, scoped exception, the same way
 * Section 1.7 scopes the workspace compute shell's dark register: a printed
 * government-ID card has its own real-world pastel/gradient "physical
 * document" look, and forcing it into console's flat white panel language
 * would make it unrecognisable as a card. So the card face uses its own
 * --idcard-* tokens (brand/tokens.css) while everything framing it -- the
 * modal, the "specimen, not a real document" callout, the flip tabs --
 * stays plain console chrome. This mirrors how a bank-card or passport
 * preview would be framed inside any other fintech console.
 *
 * Hard non-goals (see task brief / docs/DESIGN_SYSTEM.md Section 4
 * product-truth constraints, same family as "exit certificates never imply
 * a licence"):
 *  - No reproduction of Namibia's real coat of arms -- CoatOfArmsPlaceholder
 *    below is an abstract geometric rosette, not a heraldic crest.
 *  - No real fingerprint capture UI -- FingerprintGlyph is a static
 *    decorative whorl icon, never a live-scan affordance.
 *  - No raw document number anywhere: digital-id-service hashes document
 *    numbers before insert and never returns them from any endpoint (see
 *    apps/digital-id-service/src/main.ts). The "ID number" printed on the
 *    face below is generated client-side, deterministically, from the
 *    record's own opaque `id` purely for visual fidelity -- it is not, and
 *    must never be presented as, a real or recoverable document number.
 *  - Every face carries a large, non-croppable "SPECIMEN" diagonal band.
 */

export type IdentityCardRecord = {
  id?: string;
  applicant_ref?: string;
  full_name?: string;
  document_type?: string;
  method?: string;
  status?: string;
  verified_at?: string | null;
  expires_at?: string | null;
};

type CardVariant = "blue" | "pink" | "green";

const DOCUMENT_TITLES: Record<string, { line1: string; line2: string; isEId: boolean }> = {
  NAMIBIAN_E_ID: { line1: "REPUBLIC OF NAMIBIA", line2: "ELECTRONIC IDENTITY CARD", isEId: true },
  NAMIBIAN_ID_BOOK: { line1: "REPUBLIC OF NAMIBIA", line2: "NATIONAL IDENTITY CARD", isEId: false },
  PASSPORT: { line1: "REPUBLIC OF NAMIBIA", line2: "NATIONAL IDENTITY CARD", isEId: false },
  VOTER_CARD: { line1: "REPUBLIC OF NAMIBIA", line2: "NATIONAL IDENTITY CARD", isEId: false },
};

/** Deterministic, non-cryptographic string hash -- purely for picking a
 * stable visual variant / pseudo-digits from a record id, never security-relevant. */
function hashString(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function variantForRecord(seed: string): CardVariant {
  const variants: CardVariant[] = ["blue", "pink", "green"];
  return variants[hashString(seed) % variants.length];
}

/** Purely cosmetic 6-4-1 digit grouping (e.g. "987654 3210 9"), generated
 * from the record id -- never derived from, or standing in for, a real
 * document number. */
function pseudoIdNumber(seed: string): string {
  const digits = Array.from({ length: 11 }, (_, i) => {
    const h = hashString(`${seed}:${i}`);
    return (h % 10).toString();
  }).join("");
  return `${digits.slice(0, 6)} ${digits.slice(6, 10)} ${digits.slice(10, 11)}`;
}

function pseudoDate(seed: string, minYear: number, maxYear: number): { iso: string; display: string } {
  const h = hashString(seed);
  const year = minYear + (h % (maxYear - minYear));
  const month = 1 + ((h >> 4) % 12);
  const day = 1 + ((h >> 8) % 28);
  const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { iso, display: `${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}` };
}

const EYE_COLOURS = ["BROWN", "DARK BROWN", "HAZEL", "BLACK-BROWN"];

function splitName(fullName?: string): { surname: string; firstNames: string } {
  const parts = (fullName || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { surname: "SPECIMEN", firstNames: "SPECIMEN" };
  if (parts.length === 1) return { surname: parts[0].toUpperCase(), firstNames: "—" };
  const surname = parts[parts.length - 1];
  const firstNames = parts.slice(0, -1).join(" ");
  return { surname: surname.toUpperCase(), firstNames: firstNames.toUpperCase() };
}

/** Large, diagonal, non-croppable specimen band -- the same "never imply
 * this is the real thing" pattern this codebase already applies to sandbox
 * exit certificates (docs/DESIGN_SYSTEM.md Section 4). Spans past both
 * edges of the card on every axis so no reasonable crop removes it. */
function SpecimenBand() {
  const label = "SPECIMEN · SANDBOX SYNTHETIC DATA";
  return (
    <div className="idcard-specimen-band" aria-hidden="true">
      <span>{label}</span>
      <span>{label}</span>
      <span>{label}</span>
    </div>
  );
}

/** Abstract geometric rosette badge -- deliberately NOT a reproduction of
 * Namibia's national coat of arms (no eagle, no shield charge, no motto
 * scroll). A sandbox specimen must not carry a convincing government seal. */
function CoatOfArmsPlaceholder() {
  return (
    <svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="none" stroke="var(--idcard-ink)" strokeWidth="1.5" />
      <circle cx="24" cy="24" r="14" fill="none" stroke="var(--idcard-ink)" strokeWidth="1" />
      {Array.from({ length: 8 }, (_, i) => {
        const angle = (i * Math.PI) / 4;
        const x1 = 24 + Math.cos(angle) * 14;
        const y1 = 24 + Math.sin(angle) * 14;
        const x2 = 24 + Math.cos(angle) * 21;
        const y2 = 24 + Math.sin(angle) * 21;
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--idcard-ink)" strokeWidth="1.5" />;
      })}
      <circle cx="24" cy="24" r="5" fill="var(--idcard-ink)" />
    </svg>
  );
}

/** Static decorative fingerprint glyph -- a fixed whorl icon, never a live
 * capture affordance. Shown only on the e-ID variant, matching the
 * reference specimen. */
function FingerprintGlyph() {
  return (
    <svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
      {[4, 7, 10, 13].map((r) => (
        <path
          key={r}
          d={`M ${16 - r} 16 A ${r} ${r} 0 1 1 ${16 + r} 16`}
          fill="none"
          stroke="var(--idcard-ink)"
          strokeWidth="1"
          strokeLinecap="round"
        />
      ))}
      <line x1="16" y1="4" x2="16" y2="10" stroke="var(--idcard-ink)" strokeWidth="1" strokeLinecap="round" />
    </svg>
  );
}

/** Gold EMV-style contact-chip graphic -- decorative only, matches the
 * physical layout of a smart-card chip; encodes nothing. */
function ChipGraphic() {
  return (
    <div className="idcard-chip" aria-hidden="true">
      <div className="idcard-chip-grid">
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

/** Simplified, non-cartographic silhouette used purely as a faint
 * background watermark on the e-ID variant -- not a georeferenced or
 * survey-accurate outline of Namibia, just an abstract wash. */
function NamibiaWatermark() {
  return (
    <svg viewBox="0 0 100 120" className="idcard-namibia-watermark" aria-hidden="true">
      <path
        d="M38 4 L62 4 L70 20 L66 40 L74 58 L68 78 L72 100 L60 116 L44 116 L34 98 L38 76 L28 56 L34 34 L28 18 Z"
        fill="var(--idcard-ink)"
      />
    </svg>
  );
}

function PortraitPlaceholder() {
  return (
    <svg viewBox="0 0 64 76" className="idcard-portrait" role="img" aria-label="Photo placeholder, no real portrait">
      <rect width="64" height="76" fill="var(--idcard-hairline)" />
      <circle cx="32" cy="28" r="14" fill="var(--idcard-ink-muted)" />
      <path d="M8 76 C8 56 18 46 32 46 C46 46 56 56 56 76 Z" fill="var(--idcard-ink-muted)" />
    </svg>
  );
}

function SignatureScrawl() {
  return (
    <svg viewBox="0 0 120 28" className="idcard-signature" aria-hidden="true">
      <path
        d="M4 20 C 14 4, 22 4, 28 16 C 34 26, 40 10, 48 12 C 56 14, 58 22, 66 14 C 74 6, 80 18, 90 14 C 98 11, 104 20, 114 8"
        fill="none"
        stroke="var(--idcard-ink)"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function FlagAccentStripe() {
  return (
    <div className="idcard-flag-stripe" aria-hidden="true">
      <span style={{ background: "var(--idcard-flag-blue)" }} />
      <span style={{ background: "var(--idcard-flag-green)" }} />
      <span style={{ background: "var(--idcard-flag-gold)" }} />
      <span style={{ background: "var(--idcard-flag-red)" }} />
    </div>
  );
}

/** Renders a `qrcode`-generated bit matrix as a plain inline SVG (no
 * external image, no CDN, no network call at render time -- the matrix is
 * computed synchronously at build/runtime by the bundled `qrcode` package
 * and drawn here as our own <rect> grid so styling stays in our hands). */
function QrCode({ value, size = 84 }: { value: string; size?: number }) {
  const cells = useMemo(() => {
    try {
      const qr = createQrCode(value, { errorCorrectionLevel: "M" });
      const modules = qr.modules;
      const n = modules.size;
      const rects: string[] = [];
      for (let row = 0; row < n; row += 1) {
        for (let col = 0; col < n; col += 1) {
          if (modules.get(row, col)) {
            rects.push(`M${col},${row}h1v1h-1z`);
          }
        }
      }
      return { n, path: rects.join("") };
    } catch {
      return { n: 0, path: "" };
    }
  }, [value]);

  if (cells.n === 0) return null;
  return (
    <svg
      viewBox={`0 0 ${cells.n} ${cells.n}`}
      width={size}
      height={size}
      className="idcard-qr"
      role="img"
      aria-label="Sandbox relying-party check QR code (synthetic reference only)"
    >
      <rect width={cells.n} height={cells.n} fill="var(--buffr-white)" />
      <path d={cells.path} fill="var(--idcard-ink)" />
    </svg>
  );
}

export default function IdentityCardPreview({ record }: { record: IdentityCardRecord }) {
  const { apiBase } = useApi();
  const [face, setFace] = useState<"front" | "back">("front");

  const seed = record.id || record.applicant_ref || "specimen";
  const variant: CardVariant = variantForRecord(seed);
  const docKey = record.document_type && DOCUMENT_TITLES[record.document_type]
    ? record.document_type
    : "NAMIBIAN_ID_BOOK";
  const doc = DOCUMENT_TITLES[docKey];
  const idNumber = pseudoIdNumber(seed);
  const { surname, firstNames } = splitName(record.full_name);
  const dob = pseudoDate(`${seed}:dob`, 1965, 2006);
  const eyeColour = EYE_COLOURS[hashString(`${seed}:eye`) % EYE_COLOURS.length];
  const sex = hashString(`${seed}:sex`) % 2 === 0 ? "F" : "M";

  // Relying-party check endpoint for this exact record -- real gateway path
  // (apps/api-gateway/src/main.ts PREFIX_MAP["digital-id"] -> digital-id-service
  // GET /verifications/:id/check), never a raw document number or hash.
  // A GET to this URL returns {status, document_type, verified_at,
  // expires_at} only -- see apps/digital-id-service/src/main.ts `check()`.
  const checkUrl = record.id ? `${apiBase}/digital-id/verifications/${record.id}/check` : `${apiBase}/digital-id/verifications`;

  const mrzRef = (record.applicant_ref || seed).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14);
  const mrzLine1 = `IDNAM${mrzRef}${"<".repeat(Math.max(0, 25 - mrzRef.length))}`.slice(0, 30);
  const mrzLine2 = `${dob.iso.replace(/-/g, "").slice(2)}${sex}${"<".repeat(6)}NAM${"<".repeat(15)}`.slice(0, 30);
  const mrzLine3 = `${surname}<<${firstNames.replace(/\s+/g, "<")}${"<".repeat(30)}`.slice(0, 30);

  return (
    <div className="idcard-shell">
      <Tabs
        items={[
          { id: "front", label: "Front" },
          { id: "back", label: "Back" },
        ]}
        value={face}
        onChange={(id) => setFace(id as "front" | "back")}
      />
      <div className={`idcard-face idcard-variant-${variant}`}>
        {doc.isEId ? <NamibiaWatermark /> : null}
        {face === "front" ? (
          <div className="idcard-content">
            <div className="idcard-header">
              <CoatOfArmsPlaceholder />
              <div className="idcard-header-text">
                <span>{doc.line1}</span>
                <strong>{doc.line2}</strong>
              </div>
              {doc.isEId ? <FingerprintGlyph /> : null}
            </div>
            <div className="idcard-body">
              <PortraitPlaceholder />
              <div className="idcard-fields">
                <div className="idcard-field">
                  <label>ID No. (synthetic, display-only)</label>
                  <span className="idcard-mono">{idNumber}</span>
                </div>
                <div className="idcard-field">
                  <label>Surname</label>
                  <span>{surname}</span>
                </div>
                <div className="idcard-field">
                  <label>First names</label>
                  <span>{firstNames}</span>
                </div>
                {doc.isEId ? <ChipGraphic /> : null}
              </div>
            </div>
            <div className="idcard-footer">
              <SignatureScrawl />
              <FlagAccentStripe />
            </div>
          </div>
        ) : (
          <div className="idcard-content idcard-content-back">
            <div className="idcard-back-top">
              <div className="idcard-fields idcard-fields-compact">
                <div className="idcard-field">
                  <label>Date of birth (synthetic)</label>
                  <span>{dob.display}</span>
                </div>
                <div className="idcard-field">
                  <label>Citizenship</label>
                  <span>NAMIBIAN (SYNTHETIC)</span>
                </div>
                <div className="idcard-field">
                  <label>Sex</label>
                  <span>{sex}</span>
                </div>
                <div className="idcard-field">
                  <label>Eye colour</label>
                  <span>{eyeColour}</span>
                </div>
              </div>
              <div className="idcard-qr-wrap">
                <QrCode value={checkUrl} />
                <span className="idcard-qr-caption">Relying-party check</span>
              </div>
            </div>
            <div className="idcard-mrz">
              <div>{mrzLine1}</div>
              <div>{mrzLine2}</div>
              <div>{mrzLine3}</div>
              <p>Synthetic MRZ pattern -- sandbox specimen, not a valid travel-document zone.</p>
            </div>
          </div>
        )}
        <SpecimenBand />
      </div>
    </div>
  );
}
