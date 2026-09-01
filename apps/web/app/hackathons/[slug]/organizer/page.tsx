'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button } from '../../../../components/ui';
import { useEventBySlug, useVenueToken, useVenue, OrganizerConsole } from '@/features/hackathon';

const NOT_ORGANIZER_NOTICE = "You're not recognized as this event's organizer. Only the host organization's own account gets Organizer Console access.";

// Replaces the old monolithic page.tsx's OrganizerView. The role check is the
// same real server-side denial as before (hackathon-event-service's
// venue-token endpoint derives role itself — see useVenueToken.ts's comment)
// — this route just redirects back to the event page with the same notice
// text instead of setting in-memory accessNotice state on a parent view.
export default function OrganizerPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { token, role, error, loading } = useVenueToken(event?.id ?? null);

  useEffect(() => {
    if (!loading && role && role !== 'ORGANIZER') {
      router.replace(`/hackathons/${slug}?notice=${encodeURIComponent(NOT_ORGANIZER_NOTICE)}`);
    }
  }, [loading, role, router, slug]);

  if (loading || !event) {
    return <p className="hq-text-muted">Loading…</p>;
  }
  if (error || !token) {
    return <p className="hq-error-text">{error || 'Could not open the organizer console.'}</p>;
  }
  if (role !== 'ORGANIZER') {
    return <p className="hq-text-muted">Redirecting…</p>;
  }

  return <OrganizerRoom eventId={event.id} token={token} onBack={() => router.push(`/hackathons/${slug}`)} />;
}

function OrganizerRoom({ eventId, token, onBack }: { eventId: string; token: string; onBack: () => void }) {
  const venue = useVenue(eventId, token);
  return (
    <>
      <PageHeader title="Organizer console" actions={<Button variant="ghost" onClick={() => { venue.leaveRoom(); onBack(); }}>← Back to event</Button>} />
      <OrganizerConsole eventId={eventId} venue={venue} />
    </>
  );
}
