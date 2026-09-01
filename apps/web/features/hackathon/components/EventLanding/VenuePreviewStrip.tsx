'use client';

import Link from 'next/link';
import { VenueMapPreview } from '../Venue/VenueMapPreview';
import { ROOM_MAP_URLS, zoneLabelFor } from '../../utils/roomMaps';

// The design doc's own "single highest-leverage addition" — a thumbnail row of
// each public zone (excludes team-room-* and the judges-only brandberg), so a
// visitor sees the real venue before registering. Each thumbnail deep-links
// into /venue with a ?room= hint the venue route picks up on connect.
const PUBLIC_ZONES = ['lobby', 'etosha-pan', 'dune-45', 'welwitschia', 'trans-kalahari'];

export function VenuePreviewStrip({ slug }: { slug: string }) {
  return (
    <section className="hq-section hq-venue-preview-strip">
      <h2>Explore the venue</h2>
      <div className="hq-venue-preview-strip-grid">
        {PUBLIC_ZONES.map((zone) => (
          <Link
            key={zone}
            href={`/hackathons/${slug}/venue?room=${zone}`}
            className="hq-venue-preview-strip-item"
          >
            <VenueMapPreview mapUrl={ROOM_MAP_URLS[zone]} />
            <span>{zoneLabelFor(ROOM_MAP_URLS[zone])}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
