'use client';

import type { useVenue } from '../../hooks/useVenue';

/**
 * Real moderation (2026-09-01) — mute/kick a participant currently in the
 * venue. Targets come from venue.state.nearbyUsers, the same real roster
 * broadcastRoomState sends to every connected client (not proximity-filtered
 * despite the name — see useVenue.ts's position_update handler), so this
 * shows everyone in the organizer's current room. The actual authorization
 * check happens server-side in venue-websocket-service (role must be
 * ORGANIZER) — this panel calling the mute/kick functions is a request, not
 * an authority; a non-organizer socket emitting the same events gets
 * rejected regardless of whether this UI is shown to them.
 */
export function ModerationPanel({ venue }: { venue: ReturnType<typeof useVenue> }) {
  const roster = venue.state.status === 'connected' ? venue.state.nearbyUsers : [];

  if (venue.state.status !== 'connected') return null;

  return (
    <div className="hq-panel p-3">
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
        Moderate this room
      </h3>
      {roster.length === 0 ? (
        <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No one else is here yet.</p>
      ) : (
        <ul className="hq-text space-y-1" style={{ fontSize: 'var(--buffr-text-sm)' }}>
          {roster.map((u) => (
            <li key={u.userId} className="flex items-center justify-between">
              <span>{u.userId}</span>
              <span style={{ display: 'flex', gap: '0.5rem' }}>
                <button onClick={() => venue.sendModerationMute(u.userId)} className="hq-btn-ghost-sm">
                  Mute
                </button>
                <button onClick={() => venue.sendModerationKick(u.userId)} className="hq-btn-danger">
                  Kick
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
