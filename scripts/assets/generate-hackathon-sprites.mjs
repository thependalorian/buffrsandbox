#!/usr/bin/env node
// SUPERSEDED 2026-09-01 — sprite generation moved to
// generate-hackathon-sprites-inhouse.py (Python + Pillow, no external API, already
// available locally) to remove the dependency on a paid third-party service. Kept
// here only as an alternate path if a higher-fidelity AI-generated look is wanted
// later; the in-house script is the one actually run to produce the current assets.
//
// Regenerates the real sprite assets under apps/web/public/hackathon-venue-sprites/
// via the SpriteCook API (https://www.spritecook.ai/api-docs) — replaces the earlier
// canvas-primitive rendering in VenueRenderer/Avatar (2026-09-01) with actual pixel-art
// PNGs. Requires SPRITECOOK_API_KEY in the repo-root .env (gitignored — never commit
// it, never prefix it NEXT_PUBLIC_, it must stay server/build-side only).
//
// Usage: node scripts/assets/generate-hackathon-sprites.mjs [asset-name...]
//   No args regenerates every asset below. Costs real credits per image (see
//   GET https://api.spritecook.ai/v1/api/models for current per-model pricing) —
//   gpt-image-2 at quality:"low" is ~2 credits/image, used here for everything
//   except the avatar (kept on the request default model for a slightly higher-
//   fidelity single character sprite).

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(REPO_ROOT, 'apps/web/public/hackathon-venue-sprites');
const API_BASE = 'https://api.spritecook.ai/v1/api';

function loadApiKey() {
  const envPath = path.join(REPO_ROOT, '.env');
  if (!existsSync(envPath)) {
    throw new Error('.env not found at repo root — add SPRITECOOK_API_KEY there first');
  }
  const line = readFileSync(envPath, 'utf8')
    .split('\n')
    .find((l) => l.startsWith('SPRITECOOK_API_KEY='));
  if (!line) throw new Error('SPRITECOOK_API_KEY not set in .env');
  return line.slice('SPRITECOOK_API_KEY='.length).trim();
}

const ASSETS = {
  avatar: {
    prompt: 'a friendly fintech hackathon participant avatar, simple pixel character, front-facing idle pose, blue shirt',
    mode: 'assets',
    bg_mode: 'transparent',
  },
  // Namibia-inspired palette (sand, rock, muted greens) per docs/hackathon-service-design.md
  // §5.1 — the earlier "dark modern office" prompts for both floor and wall produced
  // two near-identical gray textures with almost no contrast between walkable floor
  // and walls, so the rendered venue read as a flat, borderless void. These are
  // deliberately opposite in both hue and value so the two remain visually distinct
  // even scaled down to 32px tiles.
  'floor-tile': {
    prompt: 'seamless top-down pixel-art sand floor texture tile, warm pale ochre desert sand with subtle fine grain, Namibian dune palette, no shadows, flat lighting, game tileset',
    mode: 'texture',
    bg_mode: 'include',
    model: 'gpt-image-2',
    quality: 'low',
  },
  wall: {
    prompt: 'seamless top-down pixel-art rock wall texture tile, dark muted charcoal-brown granite with visible mortar lines, Namibian rock outcrop palette, high contrast against pale sand, flat lighting, game tileset',
    mode: 'texture',
    bg_mode: 'include',
    model: 'gpt-image-2',
    quality: 'low',
  },
  kiosk: {
    prompt: 'a small pixel-art wooden information kiosk with a bulletin board, isometric-ish top-down game asset icon',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  stage: {
    prompt: 'a small pixel-art presentation stage with podium and spotlight, top-down game asset icon',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  whiteboard: {
    prompt: 'a small pixel-art whiteboard on wheels with colorful sticky notes and marker doodles, top-down game asset icon',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  'gallery-wall': {
    prompt: 'a small pixel-art gallery wall with framed photos and a trophy, top-down game asset icon',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  'mentor-desk': {
    prompt: 'a small pixel-art help desk with a bell and a laptop, top-down game asset icon, welcoming',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  'sponsor-booth': {
    prompt: 'a small pixel-art trade-show booth with a banner and table, top-down game asset icon',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  leaderboard: {
    prompt: 'a small pixel-art arcade leaderboard kiosk screen with a trophy icon, top-down game asset icon',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  portal: {
    prompt: 'a small pixel-art glowing teleport portal ring, top-down game asset icon, blue energy swirl',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
  'reglens-booth': {
    prompt: 'a small pixel-art regulatory compliance booth with a magnifying glass and a shield icon, top-down game asset',
    mode: 'assets',
    bg_mode: 'transparent',
    model: 'gpt-image-2',
    quality: 'low',
  },
};

async function generate(name, spec, apiKey) {
  const body = {
    prompt: spec.prompt,
    width: 64,
    height: 64,
    pixel: true,
    bg_mode: spec.bg_mode,
    mode: spec.mode,
    aspect_ratio: '1:1',
    ...(spec.model ? { model: spec.model, quality: spec.quality || 'low', resolution: '1K' } : {}),
  };
  const res = await fetch(`${API_BASE}/generate-sync`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok || data.status !== 'succeeded' || !data.assets?.[0]?.url) {
    throw new Error(`${name}: generation failed — ${JSON.stringify(data.error || data)}`);
  }
  const imgRes = await fetch(data.assets[0].url);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(path.join(OUT_DIR, `${name}.png`), buf);
  console.log(`${name}.png written (credits_remaining: ${data.credits_remaining})`);
}

async function main() {
  const apiKey = loadApiKey();
  const requested = process.argv.slice(2);
  const names = requested.length ? requested : Object.keys(ASSETS);
  for (const name of names) {
    const spec = ASSETS[name];
    if (!spec) {
      console.error(`unknown asset: ${name} (known: ${Object.keys(ASSETS).join(', ')})`);
      continue;
    }
    await generate(name, spec, apiKey);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
