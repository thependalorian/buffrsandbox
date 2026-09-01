'use client';

import { copy } from '../../../../lib/copy';

export function FinalCta({ onBrowse, onHost }: { onBrowse: () => void; onHost: () => void }) {
  const t = copy.hackathon.home;
  return (
    <section className="hq-section hq-final-cta">
      <h2>{t.finalCtaTitle}</h2>
      <div className="hq-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
        <button className="hq-btn-accent" onClick={onBrowse}>{t.browseCta}</button>
        <button className="hq-btn-ghost-sm" onClick={onHost}>{t.hostCta}</button>
      </div>
    </section>
  );
}
