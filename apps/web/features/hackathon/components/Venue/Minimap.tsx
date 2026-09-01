'use client';

import { useEffect, useRef, useState } from 'react';
import type { useVenue } from '../../hooks/useVenue';

// Derived from the same map JSON VenueRenderer already fetches — no separate
// art, just a small scaled-down render of the walkable/wall layout plus live
// avatar dots, so a player can see roughly where they are in the room
// without the full-size canvas.
const DEFAULT_MAP_WIDTH = 40;
const DEFAULT_MAP_HEIGHT = 30;
const SCALE = 3; // 3px per tile -> up to 120x90 for the current 40x30 rooms

type TiledLayer = { name?: string; data?: number[] };
type TiledMap = { width?: number; height?: number; layers?: TiledLayer[] };

export function Minimap({ mapUrl, venue }: { mapUrl: string; venue: ReturnType<typeof useVenue> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Real per-map dimensions (2026-09-01) — see VenueRenderer.tsx's
    // matching comment; was hardcoded to 40x30 regardless of the loaded
    // map's own real size.
    const mapWidth = mapData?.width ?? DEFAULT_MAP_WIDTH;
    const mapHeight = mapData?.height ?? DEFAULT_MAP_HEIGHT;
    canvas.width = mapWidth * SCALE;
    canvas.height = mapHeight * SCALE;

    ctx.fillStyle = '#d9c49c';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const groundLayer = (mapData?.layers || []).find((l) => l.name === 'ground');
    if (groundLayer && Array.isArray(groundLayer.data)) {
      ctx.fillStyle = '#3d332a';
      groundLayer.data.forEach((tileIndex, i) => {
        if (!tileIndex) return;
        const x = (i % mapWidth) * SCALE;
        const y = Math.floor(i / mapWidth) * SCALE;
        ctx.fillRect(x, y, SCALE, SCALE);
      });
    }

    if (venue.state.status === 'connected') {
      // Dot color follows real availability (2026-09-01) — matches the
      // status dot on each avatar's nametag, not a fixed color.
      const dotColor = { ACTIVE: '#3c7350', BUSY: '#a83a26', AWAY: '#6f6656' };
      for (const u of venue.state.nearbyUsers) {
        ctx.fillStyle = dotColor[u.availability] || '#c99a52';
        ctx.beginPath();
        ctx.arc(u.position.x * SCALE, u.position.y * SCALE, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#e8e4da';
      ctx.beginPath();
      ctx.arc(venue.state.avatarPosition.x * SCALE, venue.state.avatarPosition.y * SCALE, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [mapData, venue.state]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Room minimap"
      style={{ border: '1px solid var(--hq-border)', borderRadius: 'var(--hq-radius)', imageRendering: 'pixelated' }}
    />
  );
}
