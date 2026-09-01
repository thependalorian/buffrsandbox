'use client';

import { useState, useEffect, useRef } from 'react';
import { useJudging } from '../../hooks/useJudging';
import { useEventExtras } from '../../hooks/useEventExtras';
import { useVenue } from '../../hooks/useVenue';
import { useMyTeam } from '../../hooks/useMyTeam';
import { VenueRenderer } from './VenueRenderer';
import { VenueObjectPanel } from './VenueObjectPanel';
import { ChatOverlay } from './ChatOverlay';
import { MentorPicker } from './MentorPicker';
import { MediaPanel } from './MediaPanel';
import { LeaderboardOverlay } from './LeaderboardOverlay';
import { QueueModal } from './QueueModal';
import { Minimap } from './Minimap';
import { VirtualDPad } from './VirtualDPad';
import { ShortcutsPanel } from './ShortcutsPanel';
import { DecorationLayer } from './DecorationLayer';
import { StatusIndicator } from '../shared/StatusIndicator';
import { AvailabilityToggle } from '../shared/AvailabilityToggle';
import { WaveToast } from '../shared/WaveToast';
import { mapUrlForRoom } from '../../utils/roomMaps';
import { avatarSpriteUrl, getStoredAvatarVariant } from '../../utils/avatarVariants';

/**
 * The interactive venue room — shared by /venue and /venue/brandberg (the
 * latter passes requestedRoom="brandberg" instead of null). Extracted out of
 * the old monolithic app/hackathons/page.tsx's VenueView as part of the
 * routing migration, then reused rather than duplicated once the judges'
 * room needed the same renderer with a fixed starting room.
 */
export function VenueRoom({
  eventId,
  token,
  requestedRoom,
  onLeave,
}: {
  eventId: string;
  token: string;
  requestedRoom: string | null;
  onLeave: () => void;
}) {
  const { leaderboard } = useJudging(eventId);
  const { prizes, sponsors, schedule, publicSubmissions } = useEventExtras(eventId);
  const { teamId: myTeamId } = useMyTeam(eventId);
  // One socket connection, shared by the map renderer, minimap, D-pad, and
  // chat overlay — see VenueRenderer/ChatOverlay's comments on why they take
  // `venue` as a prop instead of each calling useVenue() themselves.
  const venue = useVenue(eventId, token);
  const [queueOpen, setQueueOpen] = useState(false);
  const [activeObject, setActiveObject] = useState<{ id?: number; name?: string } | null>(null);
  const [portalDenied, setPortalDenied] = useState<string | null>(null);
  const [mentorPeerUserId, setMentorPeerUserId] = useState<string | null>(null);
  const requestedRoomAppliedRef = useRef(false);

  const currentRoom = venue.state.status === 'connected' ? venue.state.room : 'lobby';
  const mapUrl = mapUrlForRoom(currentRoom);
  const mySpriteUrl = avatarSpriteUrl(getStoredAvatarVariant(eventId));

  // Apply a ?room= deep link (VenuePreviewStrip) or a fixed requestedRoom
  // (the /venue/brandberg wrapper) once, right after the initial lobby join
  // completes. A denial (e.g. brandberg without the judge/organizer role)
  // surfaces through the same portalDenied UX as an in-venue portal object,
  // since it's the same role_required rejection from the server either way.
  useEffect(() => {
    if (requestedRoomAppliedRef.current) return;
    if (!requestedRoom || requestedRoom === 'lobby') return;
    if (venue.state.status !== 'connected') return;
    requestedRoomAppliedRef.current = true;
    venue.changeRoom(requestedRoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when connection state flips to 'connected'
  }, [venue.state.status]);

  const handlePortal = (object: { name?: string; properties?: { target_room?: string; role_required?: string } }) => {
    const targetRoom = object.properties?.target_room;
    if (!targetRoom) return;
    const roleRequired = object.properties?.role_required;
    const myRole = venue.state.status === 'connected' ? venue.state.role : undefined;
    // Client-side pre-check for a fast, friendly denial message — the server
    // (venue-websocket-service RESTRICTED_ROOMS) enforces this for real
    // regardless of what this check decides, same defense-in-depth as the
    // venue token itself.
    if (roleRequired && myRole !== roleRequired) {
      setPortalDenied(`${object.name || 'This room'} needs the ${roleRequired} role.`);
      return;
    }
    // Team-room sentinel (2026-09-01): same defense-in-depth pattern as the
    // role check above — venue-websocket-service resolves `team-room` to the
    // caller's own team via the verified token server-side and returns
    // `no_team_assigned` if there isn't one, but that error currently drops
    // the whole socket into `status: 'error'` (useVenue.changeRoom) rather
    // than a friendly denial, so pre-check here to give the same portalDenied
    // UX a role mismatch gets instead of surfacing as a connection failure.
    if (targetRoom === 'team-room' && !myTeamId) {
      setPortalDenied('Join a team to get your own team room.');
      return;
    }
    setPortalDenied(null);
    setActiveObject(null);
    venue.changeRoom(targetRoom);
  };

  const connectionStatus = venue.state.status === 'connected' ? 'connected' : venue.state.status === 'connecting' ? 'connecting' : venue.state.status === 'error' ? 'error' : 'disconnected';

  return (
    <div className="min-h-screen">
      <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
        <button onClick={() => { venue.leaveRoom(); onLeave(); }} className="hq-text">
          ← Leave venue
        </button>
        <div className="flex items-center gap-3">
          <div className="hq-text" style={{ fontSize: 'var(--buffr-text-sm)' }}>
            Live Venue
            {venue.state.status === 'connected' && <span className="hq-text-muted" style={{ marginLeft: '0.5rem' }}>({venue.state.room})</span>}
          </div>
          <StatusIndicator status={connectionStatus} detail={venue.state.status === 'error' ? venue.state.message : undefined} />
          {venue.state.status === 'connected' && (
            <AvailabilityToggle value={venue.state.availability} onChange={venue.setAvailability} />
          )}
          <ShortcutsPanel />
        </div>
      </div>
      <WaveToast waves={venue.waves} onDismiss={venue.dismissWave} />
      <div className="max-w-7xl mx-auto px-4 pb-6 space-y-4">
        {portalDenied && <div className="hq-alert hq-alert-warning">{portalDenied}</div>}
        {venue.moderationNotice && (
          <div className="hq-alert hq-alert-warning" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <span>{venue.moderationNotice}</span>
            <button onClick={venue.dismissModerationNotice} className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
              Dismiss
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-4 items-start">
          <VenueRenderer venue={venue} mapUrl={mapUrl} onInteract={(obj) => setActiveObject(obj)} onPortal={handlePortal} mySpriteUrl={mySpriteUrl} />
          <div className="space-y-2">
            <Minimap mapUrl={mapUrl} venue={venue} />
            <DecorationLayer mapUrl={mapUrl} />
          </div>
        </div>
        <VirtualDPad mapUrl={mapUrl} venue={venue} />
        {activeObject && (
          <VenueObjectPanel
            object={activeObject}
            schedule={schedule}
            sponsors={sponsors}
            prizes={prizes}
            publicSubmissions={publicSubmissions}
            onOpenQueue={() => setQueueOpen(true)}
            onClose={() => setActiveObject(null)}
          />
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <MentorPicker eventId={eventId} value={mentorPeerUserId} onChange={setMentorPeerUserId} />
            <ChatOverlay venue={venue} teamId={myTeamId ?? undefined} mentorPeerUserId={mentorPeerUserId ?? undefined} />
          </div>
          <LeaderboardOverlay entries={leaderboard} />
        </div>
        <MediaPanel
          mediaEnabled={venue.mediaEnabled}
          mediaError={venue.mediaError}
          localStream={venue.localStream}
          remoteStreams={venue.remoteStreams}
          onToggle={venue.toggleMedia}
        />
        {queueOpen && <QueueModal eventId={eventId} onClose={() => setQueueOpen(false)} />}
        <button onClick={() => setQueueOpen(true)} className="hq-btn-accent">
          Join mentor queue
        </button>
      </div>
    </div>
  );
}
