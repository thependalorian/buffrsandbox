#!/usr/bin/env node
// Generates the Buffr HQ multi-room map set under apps/web/public/hackathon-venue-maps/.
// Each room is a 40x30 Tiled-style JSON (matches the original hand-authored lobby.json
// convention: ground layer 0=floor/1=wall, objects layer with id/name/type/x/y/width/
// height/properties). Every object reuses an existing generated sprite (see
// scripts/assets/generate-hackathon-sprites.mjs) — no new sprite spend.
//
// Architectural pass (2026-09-01): earlier revision gave every room an identical
// bordered-rectangle footprint with portals floating in the open floor. This version
// shapes each room to its purpose (plaza, open pan, amphitheater, small chamber,
// corridor) and puts every door where a door actually belongs — in a wall, not in
// the middle of the room.

import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '../..');
const OUT_DIR = path.join(REPO_ROOT, 'apps/web/public/hackathon-venue-maps');

const WIDTH = 40;
const HEIGHT = 30;

function wallCanvas() {
  return new Array(WIDTH * HEIGHT).fill(1);
}

/** Sets a rectangle to floor (0). */
function carve(data, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) continue;
      data[y * WIDTH + x] = 0;
    }
  }
}

/** Sets a rectangle back to wall (1) — used to carve an enclosed alcove out of an
 *  already-open plaza, or to round off a room's corners. */
function block(data, x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      if (x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT) continue;
      data[y * WIDTH + x] = 1;
    }
  }
}

function mapJson({ note, data, objects }) {
  return {
    compressionlevel: -1,
    width: WIDTH,
    height: HEIGHT,
    tilewidth: 32,
    tileheight: 32,
    orientation: 'orthogonal',
    renderorder: 'right-down',
    type: 'map',
    version: '1.10',
    tiledversion: '1.10.2',
    note,
    layers: [
      { name: 'ground', type: 'tilelayer', width: WIDTH, height: HEIGHT, data },
      { name: 'objects', type: 'objectgroup', objects },
    ],
  };
}

/** Reusable small-private-room template (Brandberg, Welwitschia, and each Team
 *  Rooms cell all use this shape — an intimate enclosed chamber, not a full-canvas
 *  hall with empty space around one desk). */
function smallChamber() {
  const data = wallCanvas();
  carve(data, 13, 8, 14, 14); // x13..26, y8..21
  carve(data, 19, 22, 2, 1); // one-tile vestibule notch south of the chamber
  return data;
}

const rooms = {};

// ---------------------------------------------------------------------------
// Independence Avenue — the hub. A plaza with doors on its perimeter walls
// (matching each destination's rough cardinal direction) plus a secluded,
// physically enclosed antechamber for the Brandberg portal — restricted feels
// restricted before you even click it.
// ---------------------------------------------------------------------------
{
  const data = wallCanvas();
  carve(data, 1, 1, 38, 28); // main plaza
  // Brandberg antechamber: re-wall an 9x9 block in the NE corner, carve its
  // 6x6 interior, connect it to the plaza with a single 2-tile doorway.
  block(data, 29, 1, 9, 9);
  carve(data, 31, 3, 6, 6);
  carve(data, 33, 9, 2, 1);
  // Perimeter doorways.
  carve(data, 19, 29, 2, 1); // south — main entrance (avatar spawns at 20,20)
  carve(data, 8, 0, 2, 1); // north — Etosha Pan
  carve(data, 28, 0, 2, 1); // north — Dune 45
  carve(data, 0, 6, 1, 2); // west — Welwitschia
  carve(data, 0, 21, 1, 2); // west — Team Rooms
  carve(data, 39, 14, 1, 2); // east — Trans-Kalahari

  rooms.lobby = mapJson({
    note:
      'Buffr HQ Independence Avenue — the lobby and navigation hub. A plaza with doors ' +
      'on its perimeter walls toward each destination, plus a physically enclosed ' +
      'antechamber (NE corner) for the Brandberg portal so the restricted room reads as ' +
      'secluded before you even try the door. Real architecture, not a bordered box with ' +
      'portals scattered in the open floor (docs/hackathon-service-design.md sec. 5).',
    data,
    objects: [
      { id: 1, name: 'Schedule Board', type: 'interactive', x: 17, y: 24, width: 4, height: 2, properties: { action: 'show_announcements' } },
      { id: 2, name: 'Portal — Etosha Pan', type: 'portal', x: 8, y: 0, width: 2, height: 2, properties: { target_room: 'etosha-pan' } },
      { id: 3, name: 'Portal — Dune 45', type: 'portal', x: 28, y: 0, width: 2, height: 2, properties: { target_room: 'dune-45' } },
      { id: 4, name: 'Portal — Welwitschia', type: 'portal', x: 0, y: 6, width: 2, height: 2, properties: { target_room: 'welwitschia' } },
      { id: 5, name: 'Portal — Team Rooms', type: 'portal', x: 0, y: 21, width: 2, height: 2, properties: { target_room: 'team-rooms' } },
      { id: 6, name: 'Portal — Trans-Kalahari', type: 'portal', x: 38, y: 14, width: 2, height: 2, properties: { target_room: 'trans-kalahari' } },
      {
        id: 7,
        name: 'Portal — Brandberg',
        type: 'portal',
        x: 32,
        y: 4,
        width: 2,
        height: 2,
        properties: { target_room: 'brandberg', role_required: 'JUDGE' },
      },
    ],
  });
}

// ---------------------------------------------------------------------------
// Etosha Pan — open common area. Corners rounded off the rectangle so it
// reads as an open pan/plaza, not a boxed room; furniture pushed to the edges
// to keep the center clear for the "informal conversation" it's meant for.
// ---------------------------------------------------------------------------
{
  const data = wallCanvas();
  carve(data, 1, 1, 38, 28);
  block(data, 1, 1, 6, 6); // NW corner
  block(data, 33, 1, 6, 6); // NE corner
  block(data, 1, 23, 6, 6); // SW corner
  block(data, 33, 23, 6, 6); // SE corner
  carve(data, 19, 29, 2, 1); // south doorway back to Independence Avenue

  rooms['etosha-pan'] = mapJson({
    note: 'Etosha Pan — common area for informal conversation, gallery walls, and cross-team demos. Corners rounded off the plaza for an open, pan-like footprint; furniture kept to the edges so the center stays clear.',
    data,
    objects: [
      { id: 1, name: 'Gallery Wall — Past Winners', type: 'interactive', x: 30, y: 8, width: 3, height: 14, properties: { action: 'show_submissions', filter: 'approved' } },
      { id: 2, name: 'Whiteboard — Team Ideation', type: 'interactive', x: 6, y: 13, width: 3, height: 3, properties: { action: 'open_chat', channel: 'etosha_pan_general' } },
      { id: 3, name: 'Portal — Independence Avenue', type: 'portal', x: 19, y: 28, width: 2, height: 2, properties: { target_room: 'lobby' } },
    ],
  });
}

// ---------------------------------------------------------------------------
// Dune 45 — an actual amphitheater. Built row-by-row as a trapezoid: narrow
// at the stage, widening toward the back, instead of a rectangle with a
// stage prop dropped in the corner.
// ---------------------------------------------------------------------------
{
  const data = wallCanvas();
  for (let y = 2; y <= 27; y++) {
    const t = (y - 2) / 25;
    const left = Math.round(16 + (2 - 16) * t);
    const right = Math.round(23 + (37 - 23) * t);
    carve(data, left, y, right - left + 1, 1);
  }
  carve(data, 19, 28, 2, 1); // short connector from the back row to the exit
  carve(data, 19, 29, 2, 1); // south doorway back to Independence Avenue

  rooms['dune-45'] = mapJson({
    note: 'Dune 45 — the stage for opening briefings, announcements, and closing pitches. The room itself is a trapezoid: narrow at the stage, fanning out toward the back, like a real amphitheater rather than a rectangle with a stage prop in it.',
    data,
    objects: [
      { id: 1, name: 'Main Stage', type: 'interactive', x: 17, y: 2, width: 6, height: 4, properties: { action: 'show_leaderboard', auto_refresh: true, refresh_interval: 5000 } },
      { id: 2, name: 'Leaderboard Kiosk', type: 'interactive', x: 21, y: 8, width: 3, height: 2, properties: { action: 'show_leaderboard' } },
      { id: 3, name: 'Portal — Independence Avenue', type: 'portal', x: 19, y: 28, width: 2, height: 2, properties: { target_room: 'lobby' } },
    ],
  });
}

// ---------------------------------------------------------------------------
// Brandberg — the judges' chamber. Deliberately small and enclosed (not the
// full canvas) so it feels like a private room, not a hall with a desk in it.
// Access is gated server-side in venue-websocket-service (RESTRICTED_ROOMS),
// not just by this map's geometry.
// ---------------------------------------------------------------------------
{
  const data = smallChamber();
  rooms.brandberg = mapJson({
    note:
      'Brandberg — the judges\' chamber. A small, physically enclosed room (not a full-size hall) so it ' +
      'reads as private. Access is gated to the JUDGE role by venue-websocket-service before the join ' +
      'even succeeds — see RESTRICTED_ROOMS in venue-websocket-service/src/main.ts.',
    data,
    objects: [
      { id: 1, name: 'Judging Podium', type: 'interactive', x: 18, y: 13, width: 4, height: 3, properties: { action: 'open_judging' } },
      { id: 2, name: 'Portal — Independence Avenue', type: 'portal', x: 19, y: 21, width: 2, height: 2, properties: { target_room: 'lobby' } },
    ],
  });
}

// ---------------------------------------------------------------------------
// Welwitschia — the mentor office. Same small-chamber shape as Brandberg
// (an office should feel like an office), unrestricted.
// ---------------------------------------------------------------------------
{
  const data = smallChamber();
  rooms.welwitschia = mapJson({
    note: 'Welwitschia — the mentor office for booked office hours with mentors the host lines up. A small enclosed room, same footprint family as Brandberg — an office should feel like an office, not a hall.',
    data,
    objects: [
      { id: 1, name: 'Mentor Desk', type: 'interactive', x: 18, y: 13, width: 3, height: 3, properties: { action: 'join_queue', queue_endpoint: '/api/v1/hackathon/mentor_queue' } },
      { id: 2, name: 'Portal — Independence Avenue', type: 'portal', x: 19, y: 21, width: 2, height: 2, properties: { target_room: 'lobby' } },
    ],
  });
}

// ---------------------------------------------------------------------------
// Trans-Kalahari — sponsor booths as a real trade-show aisle: a long narrow
// corridor with booths lined along both walls, not scattered across an open
// room.
// ---------------------------------------------------------------------------
{
  const data = wallCanvas();
  carve(data, 2, 11, 36, 8); // x2..37, y11..18

  rooms['trans-kalahari'] = mapJson({
    note: 'Trans-Kalahari — sponsor booths. A long narrow aisle with booths lined along both walls, like an actual trade-show corridor, instead of booths scattered across an open room.',
    data,
    objects: [
      { id: 1, name: 'Sponsor Booth — Bank Windhoek', type: 'interactive', x: 8, y: 12, width: 4, height: 2, properties: { action: 'show_sponsor_info', sponsor_id: 'bank_windhoek', url: 'https://www.bankwindhoek.com.na' } },
      { id: 2, name: 'Sponsor Booth — FNB Namibia', type: 'interactive', x: 16, y: 17, width: 4, height: 2, properties: { action: 'show_sponsor_info', sponsor_id: 'fnb_namibia' } },
      { id: 3, name: 'Buffr RegLens Booth', type: 'interactive', x: 26, y: 12, width: 4, height: 2, properties: { action: 'show_sponsor_info', sponsor_id: 'buffr_reglens' } },
      { id: 4, name: 'Portal — Independence Avenue', type: 'portal', x: 34, y: 14, width: 2, height: 2, properties: { target_room: 'lobby' } },
    ],
  });
}

// ---------------------------------------------------------------------------
// Team Rooms — a real hub-and-cells layout: a central corridor with 4 named
// doors (matching docs/hackathon-service-design.md's room-name cluster),
// each leading to its OWN distinct room instance (4 separate map/room keys,
// not one shared box everyone piles into). Still short of true per-team
// privacy — see the note below — but a genuine spatial and systems increment
// over a single shared room.
// ---------------------------------------------------------------------------
const TEAM_CELLS = [
  { key: 'team-room-swakopmund', label: 'Swakopmund', x: 8, side: 'north' },
  { key: 'team-room-luderitz', label: 'Lüderitz', x: 8, side: 'south' },
  { key: 'team-room-tsumeb', label: 'Tsumeb', x: 22, side: 'north' },
  { key: 'team-room-omaruru', label: 'Omaruru', x: 22, side: 'south' },
];

{
  const data = wallCanvas();
  carve(data, 2, 12, 36, 6); // corridor x2..37, y12..17
  const objects = [{ id: 1, name: 'Portal — Independence Avenue', type: 'portal', x: 2, y: 14, width: 2, height: 2, properties: { target_room: 'lobby' } }];
  TEAM_CELLS.forEach((cell, i) => {
    const y = cell.side === 'north' ? 10 : 18;
    carve(data, cell.x, y, 2, 2);
    objects.push({
      id: 2 + i,
      name: `Portal — ${cell.label}`,
      type: 'portal',
      x: cell.x,
      y,
      width: 2,
      height: 2,
      properties: { target_room: cell.key },
    });
  });

  rooms['team-rooms'] = mapJson({
    note:
      'Team Rooms hub — a corridor with 4 named doors (Swakopmund, Lüderitz, Tsumeb, Omaruru), each a ' +
      'portal to its OWN distinct room instance/socket room, not one shared box everyone piles into. Real ' +
      'per-team privacy (a team only ever sees its own members in its room) still needs team_id threaded ' +
      'through venue token issuance (hackathon-event-service POST /events/:id/venue-tokens currently only ' +
      'carries sub/role/exp) so a cell could be locked to one team’s roster. Not built here — flagged as ' +
      'the real next increment rather than faked with a cosmetic room label.',
    data,
    objects,
  });
}

for (const cell of TEAM_CELLS) {
  const data = smallChamber();
  rooms[cell.key] = mapJson({
    note: `${cell.label} team room — private-in-spirit instance off the Team Rooms hub. See the team-rooms hub's own note for the real-privacy caveat (shared room key today, not team-locked).`,
    data,
    objects: [
      { id: 1, name: `Whiteboard — ${cell.label}`, type: 'interactive', x: 18, y: 13, width: 3, height: 3, properties: { action: 'open_chat', channel: `team_room_${cell.key}` } },
      { id: 2, name: 'Portal — Team Rooms', type: 'portal', x: 19, y: 21, width: 2, height: 2, properties: { target_room: 'team-rooms' } },
    ],
  });
}

if (!existsSync(OUT_DIR)) mkdirSync(OUT_DIR, { recursive: true });
for (const [name, data] of Object.entries(rooms)) {
  writeFileSync(path.join(OUT_DIR, `${name}.json`), JSON.stringify(data, null, 2) + '\n');
  console.log(`${name}.json written`);
}
