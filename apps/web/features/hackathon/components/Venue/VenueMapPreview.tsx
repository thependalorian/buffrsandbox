'use client';

import { useEffect, useRef, useState } from 'react';
import { zoneLabelFor } from '../../utils/roomMaps';

const TILE_SIZE = 32;
const MAP_WIDTH = 40;
const MAP_HEIGHT = 30;
const SPRITE_BASE = '/hackathon-venue-sprites';

type TiledObject = {
  name?: string;
  type?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  properties?: { sprite?: string; [key: string]: unknown };
};
type TiledLayer = { name?: string; data?: number[]; objects?: TiledObject[] };
type TiledMap = { layers?: TiledLayer[] };

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

const OBJECT_SPRITES = ['floor-tile', 'wall', 'kiosk', 'stage', 'whiteboard', 'gallery-wall', 'mentor-desk', 'sponsor-booth', 'leaderboard', 'portal', 'reglens-booth', 'deco-rock-1', 'deco-rock-2', 'deco-rock-3', 'deco-cactus-1', 'deco-cactus-2', 'deco-bush-simple', 'deco-road-tile'];

function spriteForObject(sprites: Record<string, HTMLImageElement>, obj: TiledObject): HTMLImageElement | null {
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

/**
 * A non-interactive, no-socket snapshot of a venue room — the same draw
 * logic as VenueRenderer (ground + wall + object layers, real sprites) minus
 * live avatars/movement. Used on the Buffr HQ landing page so it actually
 * shows the venue instead of a plain event list (the landing page for a
 * space should show the space).
 */
export function VenueMapPreview({ mapUrl }: { mapUrl: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function draw() {
      const [mapData, images] = await Promise.all([
        fetch(mapUrl).then((r) => r.json()) as Promise<TiledMap>,
        Promise.all(OBJECT_SPRITES.map((n) => loadImage(`${SPRITE_BASE}/${n}.png`))).catch(() => null),
      ]);
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      canvas.width = MAP_WIDTH * TILE_SIZE;
      canvas.height = MAP_HEIGHT * TILE_SIZE;
      ctx.imageSmoothingEnabled = false;

      const sprites: Record<string, HTMLImageElement> = {};
      if (images) OBJECT_SPRITES.forEach((n, i) => (sprites[n] = images[i]));
      const floorImg = images ? sprites['floor-tile'] : null;
      const wallImg = images ? sprites.wall : null;

      for (let ty = 0; ty < MAP_HEIGHT; ty++) {
        for (let tx = 0; tx < MAP_WIDTH; tx++) {
          if (floorImg) ctx.drawImage(floorImg, tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          else {
            ctx.fillStyle = (tx + ty) % 2 === 0 ? '#d9c49c' : '#cdb98e';
            ctx.fillRect(tx * TILE_SIZE, ty * TILE_SIZE, TILE_SIZE, TILE_SIZE);
          }
        }
      }

      const groundLayer = (mapData.layers || []).find((l) => l.name === 'ground');
      groundLayer?.data?.forEach((tileIndex, i) => {
        if (!tileIndex) return;
        const x = (i % MAP_WIDTH) * TILE_SIZE;
        const y = Math.floor(i / MAP_WIDTH) * TILE_SIZE;
        if (wallImg) ctx.drawImage(wallImg, x, y, TILE_SIZE, TILE_SIZE);
        else {
          ctx.fillStyle = '#3d332a';
          ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
          ctx.strokeStyle = '#5c4d3d';
          ctx.strokeRect(x + 0.5, y + 0.5, TILE_SIZE - 1, TILE_SIZE - 1);
        }
      });

      const objectLayer = (mapData.layers || []).find((l) => l.name === 'objects');
      objectLayer?.objects?.forEach((obj) => {
        const x = (obj.x || 0) * TILE_SIZE;
        const y = (obj.y || 0) * TILE_SIZE;
        const w = (obj.width || 1) * TILE_SIZE;
        const h = (obj.height || 1) * TILE_SIZE;
        const icon = images ? spriteForObject(sprites, obj) : null;
        if (icon) {
          const size = Math.min(w, h);
          ctx.drawImage(icon, x + (w - size) / 2, y + (h - size) / 2, size, size);
        } else {
          // Sprites failed to load — draw the same fallback marker VenueRenderer
          // uses instead of leaving the object invisible (a missing icon reads
          // as "the map is broken", a shape at least reads as "something is here").
          ctx.fillStyle = 'rgba(201, 154, 82, 0.15)';
          ctx.fillRect(x, y, w, h);
          ctx.strokeStyle = '#c99a52';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, w, h);
        }
      });

      const label = zoneLabelFor(mapUrl).toUpperCase();
      ctx.font = 'bold 13px monospace';
      const labelWidth = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(28, 26, 23, 0.85)';
      ctx.fillRect(8, 8, labelWidth + 16, 24);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.strokeRect(8.5, 8.5, labelWidth + 15, 23);
      ctx.fillStyle = '#e8e4da';
      ctx.fillText(label, 16, 25);

      setReady(true);
    }
    draw().catch(() => setReady(false));
    return () => {
      cancelled = true;
    };
  }, [mapUrl]);

  return (
    <div className="hq-venue-preview">
      <div className="hq-venue-preview-frame">
        <canvas ref={canvasRef} style={{ imageRendering: 'pixelated', opacity: ready ? 1 : 0 }} />
      </div>
      <div className="hq-venue-preview-caption">
        <span>The venue — Independence Avenue, entry lobby</span>
        <span>Open an event below, then Enter Buffr HQ to walk in</span>
      </div>
    </div>
  );
}
