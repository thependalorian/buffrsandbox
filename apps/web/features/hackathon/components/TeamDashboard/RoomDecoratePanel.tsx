'use client';

import { useEffect, useState } from 'react';
import { VenueMapPreview } from '../Venue/VenueMapPreview';
import { mapUrlForRoom, zoneLabelForRoom } from '../../utils/roomMaps';

// Real per-team room (2026-09-01): `roomId` is now the real
// `team-room:{teamId}` key every team's venue room actually uses (see
// teamRoomKeyFor in apps/venue-websocket-service/src/main.ts), resolved here
// to the one shared team-room-template.json every team's room renders from.
// hackathon-team-service still has no endpoint to set a per-team room color
// (only PATCH teams/:teamId/captain exists beyond team creation), and the
// shared template has no `team_room`/`room_color` object the way the old
// fixed team-room-*.json maps did, so this stays a live preview of the room
// layout, not an editable "set your color" control — there is nowhere real
// to persist a per-team color yet.
export function RoomDecoratePanel({ roomId }: { roomId: string }) {
  const [roomColor, setRoomColor] = useState<string | null>(null);
  const mapUrl = mapUrlForRoom(roomId);

  useEffect(() => {
    let cancelled = false;
    fetch(mapUrl)
      .then((res) => res.json())
      .then((data: { layers?: Array<{ name?: string; objects?: Array<{ type?: string; properties?: { room_color?: string } }> }> }) => {
        if (cancelled) return;
        const objectLayer = (data.layers || []).find((l) => l.name === 'objects');
        const teamRoom = (objectLayer?.objects || []).find((o) => o.type === 'team_room');
        setRoomColor(teamRoom?.properties?.room_color || null);
      })
      .catch(() => setRoomColor(null));
    return () => {
      cancelled = true;
    };
  }, [mapUrl]);

  return (
    <div className="hq-panel" style={{ padding: 'var(--buffr-space-4)' }}>
      <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)', marginBottom: 'var(--buffr-space-2)' }}>
        Your room: {zoneLabelForRoom(roomId)}
      </h3>
      <VenueMapPreview mapUrl={mapUrl} />
      {roomColor && (
        <div className="flex items-center gap-2" style={{ marginTop: 'var(--buffr-space-2)' }}>
          <span aria-hidden="true" style={{ width: '0.9rem', height: '0.9rem', borderRadius: '3px', background: roomColor, border: '1px solid var(--hq-border)', display: 'inline-block' }} />
          <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>Room banner color (fixed for now, not yet editable per team)</span>
        </div>
      )}
    </div>
  );
}
