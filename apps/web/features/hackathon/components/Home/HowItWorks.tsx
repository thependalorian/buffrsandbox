'use client';

import { copy } from '../../../../lib/copy';

// Colored rounded-square icon chips (2026-09-01) — matches the reference's
// feature-card icon-badge pattern (a colored chip + label), using this
// product's own --hq-* accents rather than copying the reference's blue/
// lavender hues literally. Simple inline SVGs, same convention as
// shared/Badge.tsx's medallion (no icon library dependency for four icons).
const STEP_ICONS = [
  { tint: 'var(--hq-amber-dim)', stroke: 'var(--hq-amber)', path: 'M12 12a4 4 0 100-8 4 4 0 000 8zm-7 8a7 7 0 0114 0' }, // register: person
  { tint: 'var(--hq-gami-violet-dim)', stroke: 'var(--hq-gami-violet)', path: 'M8 12a3 3 0 100-6 3 3 0 000 6zm8 0a3 3 0 100-6 3 3 0 000 6zM3 19a5 5 0 0110 0M11 19a5 5 0 0110 0' }, // team up: people
  { tint: 'rgba(60,115,80,0.10)', stroke: 'var(--hq-signal-green)', path: 'M4 20l6-6M14.5 4.5l5 5-3 3-5-5 3-3zM9 14l-2 5 5-2 6.5-6.5-3-3L9 14z' }, // build: tool
  { tint: 'var(--hq-amber-dim)', stroke: 'var(--hq-ember)', path: 'M8 21h8M12 17v4M6 4h12v3a6 6 0 01-12 0V4zM6 6H4a2 2 0 002 2M18 6h2a2 2 0 01-2 2' }, // judged live: trophy
];

function StepIcon({ tint, stroke, path }: { tint: string; stroke: string; path: string }) {
  return (
    <span className="hq-step-icon" style={{ background: tint }} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
        <path d={path} stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export function HowItWorks() {
  const t = copy.hackathon.home;
  return (
    <section className="hq-how-it-works">
      <h2>{t.howItWorksTitle}</h2>
      <div className="hq-how-it-works-grid">
        {t.howItWorksSteps.map((step, i) => (
          <div className="hq-step" key={step.title}>
            <StepIcon {...STEP_ICONS[i % STEP_ICONS.length]} />
            <strong>{step.title}</strong>
            <p>{step.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
