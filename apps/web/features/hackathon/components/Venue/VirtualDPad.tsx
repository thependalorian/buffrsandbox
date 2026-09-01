'use client';

import { useEffect, useState } from 'react';
import type { useVenue } from '../../hooks/useVenue';
import { isWalkable, type TiledMap } from '../../utils/roomMaps';

// Touch/mobile equivalent of VenueRenderer's arrow-key/WASD movement — reuses
// the same isWalkable() check so a tap can't do anything a keypress couldn't
// (the server still validates every move regardless, same defense-in-depth
// as everywhere else in the venue).
export function VirtualDPad({ mapUrl, venue }: { mapUrl: string; venue: ReturnType<typeof useVenue> }) {
  const [mapData, setMapData] = useState<TiledMap | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(mapUrl)
      .then((res) => res.json())
      .then((data) => !cancelled && setMapData(data))
      .catch(() => !cancelled && setMapData({ layers: [] }));
    return () => {
      cancelled = true;
    };
  }, [mapUrl]);

  if (venue.state.status !== 'connected') return null;
  const position = venue.state.avatarPosition;

  const move = (dx: number, dy: number) => {
    const nextX = position.x + dx;
    const nextY = position.y + dy;
    if (!isWalkable(nextX, nextY, mapData)) return;
    venue.moveTo(nextX, nextY);
  };

  return (
    <div className="hq-dpad" aria-label="Move avatar">
      <button aria-label="Up" onClick={() => move(0, -1)} className="hq-dpad-btn hq-dpad-up">▲</button>
      <button aria-label="Left" onClick={() => move(-1, 0)} className="hq-dpad-btn hq-dpad-left">◀</button>
      <button aria-label="Down" onClick={() => move(0, 1)} className="hq-dpad-btn hq-dpad-down">▼</button>
      <button aria-label="Right" onClick={() => move(1, 0)} className="hq-dpad-btn hq-dpad-right">▶</button>
    </div>
  );
}
