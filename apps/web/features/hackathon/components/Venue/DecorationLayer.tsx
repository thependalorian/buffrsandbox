'use client';

import { useEffect, useState } from 'react';

// VenueRenderer.tsx's own canvas draw() pass already renders every
// `type: 'decoration'` map object inline (keyed by properties.sprite) — a
// second canvas layer here would just redraw the same pixels. This component
// is the honest alternative: a small real legend crediting which decoration
// sprites actually appear in the current room, read from the same map JSON,
// rather than fabricating a second render path that duplicates VenueRenderer.
const SPRITE_LABELS: Record<string, string> = {
  'deco-rock-1': 'Rock',
  'deco-rock-2': 'Rock',
  'deco-rock-3': 'Rock',
  'deco-cactus-1': 'Cactus',
  'deco-cactus-2': 'Cactus',
  'deco-bush-simple': 'Bush',
  'deco-road-tile': 'Road',
};

export function DecorationLayer({ mapUrl }: { mapUrl: string }) {
  const [labels, setLabels] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    fetch(mapUrl)
      .then((res) => res.json())
      .then((data: { layers?: Array<{ name?: string; objects?: Array<{ type?: string; properties?: { sprite?: string } }> }> }) => {
        if (cancelled) return;
        const objectLayer = (data.layers || []).find((l) => l.name === 'objects');
        const sprites = new Set<string>();
        for (const obj of objectLayer?.objects || []) {
          if (obj.type === 'decoration' && typeof obj.properties?.sprite === 'string') {
            sprites.add(SPRITE_LABELS[obj.properties.sprite] || obj.properties.sprite);
          }
        }
        setLabels(Array.from(sprites));
      })
      .catch(() => setLabels([]));
    return () => {
      cancelled = true;
    };
  }, [mapUrl]);

  if (labels.length === 0) return null;

  return (
    <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
      Scenery in this room: {labels.join(', ')}
    </p>
  );
}
