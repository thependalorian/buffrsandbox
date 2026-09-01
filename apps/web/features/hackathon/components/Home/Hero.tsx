'use client';

import { copy } from '../../../../lib/copy';
import { VenueMapPreview } from '../Venue/VenueMapPreview';

export function Hero({ onBrowse, onHost }: { onBrowse: () => void; onHost: () => void }) {
  const t = copy.hackathon.home;
  return (
    <section className="hq-hero hq-home-hero">
      <div className="hq-home-hero-copy">
        <h1>{t.heroHeadline}</h1>
        <p>{t.heroSub}</p>
        <div className="hq-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
          <button className="hq-btn-accent" onClick={onBrowse}>{t.browseCta}</button>
          <button className="hq-btn-ghost-sm" onClick={onHost}>{t.hostCta}</button>
        </div>
      </div>
      {/* Live composited render, not a static screenshot — VenueMapPreview draws
          the real lobby.json map data, matching the design doc's rule that any
          "what you'll see" preview must be a live venue render. */}
      <VenueMapPreview mapUrl="/hackathon-venue-maps/lobby.json" />
    </section>
  );
}
