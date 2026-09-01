'use client';

import { copy } from '../../../../lib/copy';
import { VenueMapPreview } from '../Venue/VenueMapPreview';

export function VenueShowcase() {
  const t = copy.hackathon.home;
  return (
    <section className="hq-venue-showcase">
      <h2>{t.venueShowcaseTitle}</h2>
      <p>{t.venueShowcaseSub}</p>
      {/* etosha-pan.json is the common area — the most visually interesting
          zone per the design doc's own recommendation for this showcase. */}
      <VenueMapPreview mapUrl="/hackathon-venue-maps/etosha-pan.json" />
    </section>
  );
}
