'use client';

import type { Sponsor } from '../../utils/types';

// Corrected 2026-09-01 (§4.3): links each card visually to the real
// in-venue sponsor-booth.png sprite (Trans-Kalahari Corridor is where
// VenueRenderer places these, per §5.2's booth_bw example) so a visitor
// understands sponsors have a physical presence, not just a logo strip.
export function Sponsors({ sponsors }: { sponsors: Sponsor[] }) {
  if (!sponsors.length) return null;
  return (
    <section className="hq-section">
      <h2>Sponsors</h2>
      <div className="hq-sponsor-grid">
        {sponsors.map((sponsor) => (
          <div key={sponsor.id} className="hq-sponsor-card">
            {sponsor.logo_url ? (
              <img src={sponsor.logo_url} alt={sponsor.name} />
            ) : (
              <div className="hq-sponsor-mark" aria-hidden="true">
                {sponsor.name.charAt(0).toUpperCase()}
              </div>
            )}
            <p className="hq-sponsor-name">{sponsor.name}</p>
            {sponsor.booth_id && (
              <div className="hq-sponsor-booth-tag">
                {/* eslint-disable-next-line @next/next/no-img-element -- static sprite, matches Avatar.tsx */}
                <img src="/hackathon-venue-sprites/sponsor-booth.png" alt="" width={16} height={16} style={{ imageRendering: 'pixelated' }} />
                <span>Find them in the venue</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
