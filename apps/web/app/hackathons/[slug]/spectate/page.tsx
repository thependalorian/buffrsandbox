'use client';

import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button } from '../../../../components/ui';
import { useEventBySlug, useVenueToken, useVenue, VenueRenderer, StatusIndicator } from '@/features/hackathon';
import { mapUrlForRoom } from '../../../../features/hackathon/utils/roomMaps';

// Read-only camera view (docs/hackathon-service-design.md §4.13). Requests a
// real server-side SPECTATOR role (hackathon-event-service's venue-tokens
// endpoint honors `spectate: true` as a safe downgrade for a plain
// participant) — venue-websocket-service rejects move/interact/chat/
// media-toggle for that role itself, not just this page's own `readOnly`
// suppression on useVenue. A judge/mentor/organizer who opens this route
// keeps their real role, since spectate can only ever de-escalate.
export default function SpectatePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { token, error, loading } = useVenueToken(event?.id ?? null, { spectate: true });

  if (loading || !event) {
    return <p className="hq-text-muted">Loading…</p>;
  }
  if (error || !token) {
    return <p className="hq-error-text">{error || 'Could not open spectator view.'}</p>;
  }

  return <SpectateRoom eventId={event.id} token={token} onBack={() => router.push(`/hackathons/${slug}`)} />;
}

function SpectateRoom({ eventId, token, onBack }: { eventId: string; token: string; onBack: () => void }) {
  const venue = useVenue(eventId, token, { readOnly: true });
  const currentRoom = venue.state.status === 'connected' ? venue.state.room : 'lobby';
  const mapUrl = mapUrlForRoom(currentRoom);
  const connectionStatus = venue.state.status === 'connected' ? 'connected' : venue.state.status === 'connecting' ? 'connecting' : venue.state.status === 'error' ? 'error' : 'disconnected';

  return (
    <>
      <PageHeader
        title="Spectator view"
        description="Read-only. You can watch the venue, but you can't move or interact."
        actions={<Button variant="ghost" onClick={onBack}>← Back to event</Button>}
      />
      <div className="flex items-center gap-3" style={{ marginBottom: 'var(--buffr-space-3)' }}>
        <StatusIndicator status={connectionStatus} detail={venue.state.status === 'error' ? venue.state.message : undefined} />
      </div>
      <VenueRenderer venue={venue} mapUrl={mapUrl} />
    </>
  );
}
