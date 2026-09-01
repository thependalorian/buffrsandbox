'use client';

import { Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEventBySlug, useVenueToken, VenueRoom } from '@/features/hackathon';

// Replaces the old monolithic page.tsx's VenueView. The old flow issued a
// venue token from a click on "Enter Buffr HQ" in EventDetailView and passed
// it down through in-memory view state; this route now issues its own token
// on mount (useVenueToken) since it's reached directly via URL/back-button/
// deep link instead of only via that one click path.
export default function VenuePage() {
  return (
    <Suspense fallback={<p className="hq-text-muted">Entering venue…</p>}>
      <VenuePageInner />
    </Suspense>
  );
}

// useSearchParams() (for ?room=) requires a Suspense boundary above it at
// build time — split out so the outer default export can provide one.
function VenuePageInner() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedRoom = searchParams.get('room');
  const { event } = useEventBySlug(slug);
  const { token, error: tokenError, loading: tokenLoading } = useVenueToken(event?.id ?? null);

  if (tokenLoading || !event) {
    return <p className="hq-text-muted">Entering venue…</p>;
  }
  if (tokenError || !token) {
    return <p className="hq-error-text">{tokenError || 'Could not enter the venue.'}</p>;
  }

  return <VenueRoom eventId={event.id} token={token} requestedRoom={requestedRoom} onLeave={() => router.push(`/hackathons/${slug}`)} />;
}
