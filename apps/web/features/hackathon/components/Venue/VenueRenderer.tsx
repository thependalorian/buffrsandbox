'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { Avatar } from './Avatar';
import type { useVenue } from '../../hooks/useVenue';
import { zoneLabelFor, MAP_WIDTH, MAP_HEIGHT, isWalkable } from '../../utils/roomMaps';

const TILE_SIZE = 32;
const SPRITE_BASE = '/hackathon-venue-sprites';

type TiledObject = {
  id?: number;
  name?: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties?: { target_room?: string; role_required?: string; action?: string; [key: string]: unknown };
};
type TiledLayer = { name?: string; data?: number[]; objects?: TiledObject[] };
type TiledMap = { width?: number; height?: number; layers?: TiledLayer[] };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const MOVE_KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

/**
 * Takes the venue connection as props rather than calling useVenue() itself — the
 * socket connection is owned once by the parent view (so chat, presence, and the
 * map renderer all share the same room membership instead of each opening its own
 * socket and duplicating the avatar).
 *
 * Renders real pixel-art sprites (apps/web/public/hackathon-venue-sprites/, generated
 * via scripts/assets/generate-hackathon-sprites.mjs / the SpriteCook API,
 * 2026-09-01) instead of flat canvas rectangles. "Main Stage" gets its own sprite;
 * every other object reuses the generic kiosk sprite with its name label — a full
 * per-object-type sprite set is a straightforward extension of the same script,
 * not built out here to keep the generation credit spend small.
 */
export function VenueRenderer({
  mapUrl,
  venue,
  onInteract,
  onPortal,
  mySpriteUrl,
}: {
  mapUrl: string;
  venue: ReturnType<typeof useVenue>;
  onInteract?: (object: TiledObject) => void;
  /** Fired instead of onInteract for a portal-type object — the caller decides
   *  how to switch rooms (venue.changeRoom) and how to surface a role_required
   *  denial in the UI. VenueRenderer itself stays map-agnostic. */
  onPortal?: (object: TiledObject) => void;
  /** Real per-participant avatar variant (2026-09-01, utils/avatarVariants.ts)
   *  for "you" only — there's no backend field to sync a chosen sprite to
   *  other participants, so nearby avatars always render the shared default;
   *  the caller (VenueRoom.tsx) resolves this from localStorage since it
   *  already owns eventId, keeping this component map-agnostic. */
  mySpriteUrl?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [mapData, setMapData] = useState<TiledMap | null>(null);
  const spritesRef = useRef<Record<string, HTMLImageElement>>({});
  const [spritesReady, setSpritesReady] = useState(false);
  const { state, interact, moveTo } = venue;

  useEffect(() => {
    fetch(mapUrl)
      .then((res) => res.json())
      .then((data) => setMapData(data))
      .catch(() => {
        // No map asset exists for this event — render an empty ground plane rather
        // than failing the whole venue view.
        setMapData({ layers: [] });
      });
  }, [mapUrl]);

  const OBJECT_SPRITES = ['floor-tile', 'wall', 'kiosk', 'stage', 'whiteboard', 'gallery-wall', 'mentor-desk', 'sponsor-booth', 'leaderboard', 'portal', 'reglens-booth', 'deco-rock-1', 'deco-rock-2', 'deco-rock-3', 'deco-cactus-1', 'deco-cactus-2', 'deco-bush-simple', 'deco-road-tile'];

  useEffect(() => {
    let cancelled = false;
    Promise.all(OBJECT_SPRITES.map((name) => loadImage(`${SPRITE_BASE}/${name}.png`)))
      .then((images) => {
        if (cancelled) return;
        const map: Record<string, HTMLImageElement> = {};
        OBJECT_SPRITES.forEach((name, i) => (map[name] = images[i]));
        spritesRef.current = map;
        setSpritesReady(true);
      })
      .catch(() => {
        // Sprite files missing (not yet generated) — draw() falls back to flat fills.
        setSpritesReady(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- OBJECT_SPRITES is a fixed literal, not state
  }, []);

  /** Maps a map object's display name to a specific generated sprite — falls back
   *  to the generic kiosk icon for anything not named after a known object type.
   *  Decoration objects (curated craftpix scenery, 2026-09-01) are keyed by
   *  their own `properties.sprite` instead of a name match, since "Decoration"
   *  isn't a distinct name per instance. */
  function spriteForObject(obj: TiledObject): HTMLImageElement | null {
    if (!spritesReady) return null;
    const sprites = spritesRef.current;
    if (obj.type === 'decoration') {
      const spriteName = obj.properties?.sprite;
      return typeof spriteName === 'string' ? sprites[spriteName] ?? null : null;
    }
    const name = obj.name;
    if (!name) return sprites.kiosk;
    if (name === 'Main Stage') return sprites.stage;
    if (name.startsWith('Whiteboard')) return sprites.whiteboard;
    if (name.startsWith('Gallery Wall')) return sprites['gallery-wall'];
    if (name === 'Mentor Desk') return sprites['mentor-desk'];
    if (name.startsWith('Sponsor Booth')) return sprites['sponsor-booth'];
    if (name === 'Leaderboard Kiosk') return sprites.leaderboard;
    if (name.startsWith('Portal')) return sprites.portal;
    if (name === 'Buffr RegLens Booth') return sprites['reglens-booth'];
    return sprites.kiosk;
  }

  const handleInteractClick = useCallback(
    (object: TiledObject) => {
      if (typeof object.id === 'number') interact(object.id);
      onInteract?.(object);
    },
    [interact, onInteract],
  );

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Real per-map dimensions (2026-09-01) — was hardcoded to MAP_WIDTH/
    // MAP_HEIGHT regardless of the loaded map's own real size (see
    // roomMaps.ts's isWalkable() comment for the full "why this matters":
    // every room shipped so far happens to be 40x30, but a differently-sized
    // room would render at the wrong canvas size and misread the ground
    // layer's row width entirely, not just clip at the wrong edge).
    const mapWidth = mapData?.width ?? MAP_WIDTH;
    const mapHeight = mapData?.height ?? MAP_HEIGHT;

    canvas.width = mapWidth * TILE_SIZE;
    canvas.height = mapHeight * TILE_SIZE;
    ctx.imageSmoothingEnabled = false;

    const sprites = spritesRef.current;
    const floorImg = spritesReady ? sprites['floor-tile'] : null;
    const wallImg = spritesReady ? sprites.wall : null;

    for (let ty = 0; ty < mapHeight; ty++) {
      for (let tx = 0; tx < mapWidth; tx++) {
        if (floorImg) {
          ctx.drawImage(floorImg, tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        } else {
          // Namibian dune sand, two-tone checkerboard — matches the floor-tile.png
          // generation prompt's palette (scripts/assets/generate-hackathon-sprites.mjs).
          ctx.fillStyle = (tx + ty) % 2 === 0 ? '#d9c49c' : '#cdb98e';
          ctx.fillRect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    if (!mapData) return;

    const groundLayer = (mapData.layers || []).find((l) => l.name === 'ground');
    if (groundLayer && Array.isArray(groundLayer.data)) {
      groundLayer.data.forEach((tileIndex, i) => {
        if (!tileIndex) return; // 0 = open floor, already drawn above
        const x = (i % mapWidth) * TILE_SIZE;
        const y = Math.floor(i / mapWidth) * TILE_SIZE;
        if (wallImg) {
          ctx.drawImage(wallImg, x, y, TILE_SIZE, TILE_SIZE);
        } else {
          // Namibian rock — dark, high-contrast against the sand floor above.
          ctx.fillStyle = '#3d332a';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = '#5c4d3d';
          ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        }
      });
    }

    const objectLayer = (mapData.layers || []).find((l) => l.name === 'objects');
    if (objectLayer && Array.isArray(objectLayer.objects)) {
      objectLayer.objects.forEach((obj) => {
        const x = (obj.x || 0) * TILE_SIZE;
        const y = (obj.y || 0) * TILE_SIZE;
        const w = (obj.width || 1) * TILE_SIZE;
        const h = (obj.height || 1) * TILE_SIZE;
        const icon = spriteForObject(obj);
        if (icon) {
          // Center the (roughly square) icon sprite within the object's footprint.
          const size = Math.min(w, h);
          ctx.drawImage(icon, x + (w - size) / 2, y + (h - size) / 2, size, size);
        } else if (obj.type !== 'decoration') {
          // Keep in sync by hand with globals.css's --hq-amber-dim/--hq-amber —
          // canvas fill/stroke can't reference a CSS variable.
          ctx.fillStyle = 'rgba(201, 154, 82, 0.15)';
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = '#c99a52';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, w, h);
        }
        // Decorations are passive scenery (curated craftpix sprites, 2026-09-01)
        // — no name-plate label, no interactive-looking amber fallback box,
        // matching how Avatar.tsx/InteractiveObject.tsx keep interactive vs.
        // passive elements visually distinct rather than labeling a rock like
        // a clickable kiosk.
        if (obj.type === 'decoration') return;
        ctx.fillStyle = '#1c1a17'; // --hq-void-raised
        ctx.fillRect(x, y + h - 12, w, 12);
        ctx.fillStyle = '#e0c896'; // muted amber-tinted label text, softer than the old #fde68a
        ctx.font = '9px monospace';
        ctx.fillText(obj.name || 'object', x + 2, y + h - 3, w - 4);
      });
    }

    // Zone name plate — top-left, drawn last so it sits above floor/walls/objects.
    // A room needs to say where it is; without this every zone looks the same.
    // Fully rounded pill (2026-09-01) instead of a sharp rectangle, matching
    // Gather.town's own room-label pill (real reference screenshots).
    const label = zoneLabelFor(mapUrl).toUpperCase();
    ctx.font = 'bold 13px monospace';
    const labelWidth = ctx.measureText(label).width;
    const plateW = labelWidth + 16;
    const plateH = 24;
    ctx.fillStyle = 'rgba(28, 26, 23, 0.85)'; // --hq-void-raised, translucent
    ctx.beginPath();
    ctx.roundRect(8, 8, plateW, plateH, plateH / 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)'; // --hq-border
    ctx.beginPath();
    ctx.roundRect(8.5, 8.5, plateW - 1, plateH - 1, (plateH - 1) / 2);
    ctx.stroke();
    ctx.fillStyle = '#e8e4da'; // --hq-ink
    ctx.fillText(label, 16, 25);
  }, [mapData, spritesReady, mapUrl]);

  useEffect(() => {
    draw();
  }, [draw]);

  // Arrow keys / WASD move one tile at a time. The server is the sole source of
  // truth for position (useVenue syncs avatarPosition from its own broadcast
  // echo), so this only ever emits a move — it never updates local state
  // directly. A ref tracks the latest known position so the listener (attached
  // once) always reasons from current data instead of a stale closure.
  const positionRef = useRef({ x: 20, y: 20 });
  useEffect(() => {
    if (state.status === 'connected') positionRef.current = state.avatarPosition;
  }, [state]);

  useEffect(() => {
    if (state.status !== 'connected') return;
    let lastMove = 0;
    const MOVE_THROTTLE_MS = 90;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return;
      const delta = MOVE_KEYS[e.key];
      if (!delta) return;
      e.preventDefault();
      const now = Date.now();
      if (now - lastMove < MOVE_THROTTLE_MS) return;
      const [dx, dy] = delta;
      const nextX = positionRef.current.x + dx;
      const nextY = positionRef.current.y + dy;
      if (!isWalkable(nextX, nextY, mapData)) return;
      lastMove = now;
      moveTo(nextX, nextY);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.status, mapData, moveTo]);

  const handleCanvasClick = useCallback(
    (e: React.MouseEvent<HTMLCanvasElement>) => {
      if (!mapData) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = (e.clientX - rect.left) / TILE_SIZE;
      const clickY = (e.clientY - rect.top) / TILE_SIZE;
      const objectLayer = (mapData.layers || []).find((l) => l.name === 'objects');
      const hit = (objectLayer?.objects || []).find(
        (obj) =>
          obj.type !== 'decoration' && // passive scenery, not clickable — see spriteForObject
          clickX >= (obj.x || 0) &&
          clickX <= (obj.x || 0) + (obj.width || 0) &&
          clickY >= (obj.y || 0) &&
          clickY <= (obj.y || 0) + (obj.height || 0),
      );
      if (hit) {
        if (hit.type === 'portal') {
          onPortal?.(hit);
        } else {
          handleInteractClick(hit);
        }
      }
    },
    [mapData, handleInteractClick, onPortal],
  );

  return (
    <div className="relative">
      {state.status === 'error' && (
        <div className="hq-alert hq-alert-warning" style={{ marginBottom: 'var(--buffr-space-2)' }}>
          Venue connection error: {state.message}
        </div>
      )}
      {state.status === 'connecting' && (
        <div className="hq-text-muted" style={{ marginBottom: 'var(--buffr-space-2)', fontSize: 'var(--buffr-text-sm)' }}>
          Connecting to venue…
        </div>
      )}
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="cursor-pointer"
        style={{ border: '1px solid var(--hq-border)', borderRadius: 'var(--hq-radius)', imageRendering: 'pixelated' }}
      />
      {state.status === 'connected' && (
        <div className="absolute inset-0 pointer-events-none">
          <Avatar position={state.avatarPosition} label="you" availability={state.availability} spriteUrl={mySpriteUrl} />
          {state.nearbyUsers.map((u) => (
            <Avatar
              key={u.userId}
              position={u.position}
              label={u.userId}
              availability={u.availability}
              onWave={() => venue.sendWave(u.userId)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
