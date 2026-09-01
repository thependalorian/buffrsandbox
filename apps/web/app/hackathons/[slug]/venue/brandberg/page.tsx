'use client';

import { useParams, useRouter } from 'next/navigation';
import { useEventBySlug, useVenueToken, VenueRoom } from '@/features/hackathon';

// Judges' room direct link (docs/hackathon-service-design.md §4.8). Access is
// enforced server-side via the existing venue-token role check — this route
// just attempts the "brandberg" room on mount instead of starting in lobby;
// VenueRoom's requestedRoom effect reuses the same role_required denial UX a
// portal object inside the venue already shows for a non-judge/organizer.
export default function BrandbergPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { token, error, loading } = useVenueToken(event?.id ?? null);

  if (loading || !event) {
    return <p className="hq-text-muted">Entering venue…</p>;
  }
  if (error || !token) {
    return <p className="hq-error-text">{error || 'Could not enter the venue.'}</p>;
  }

  return <VenueRoom eventId={event.id} token={token} requestedRoom="brandberg" onLeave={() => router.push(`/hackathons/${slug}`)} />;
}
