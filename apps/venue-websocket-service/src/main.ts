import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {
  Controller,
  Get,
  Param,
  Module,
  Injectable,
} from '@nestjs/common';
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { randomUUID } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { getPool } from '@buffrsandbox/db';

const UPSTREAM_EVENTS = process.env.UPSTREAM_HACKATHON_EVENTS || 'http://127.0.0.1:3011';
const UPSTREAM_TEAMS = process.env.UPSTREAM_HACKATHON_TEAMS || 'http://127.0.0.1:3018';

// --- Map data: this service is a separate Docker container from apps/web, so
// it can't read apps/web/public/hackathon-venue-maps/*.json at runtime without
// a cross-service filesystem dependency the standing "unbundle" rule would
// flag — these are the service's own copy (kept in sync by hand, see
// docs/hackathon-service-design.md), bundled into its own image via the
// existing `COPY apps/venue-websocket-service apps/venue-websocket-service`
// Dockerfile step, no Dockerfile change needed. Loaded once at startup.
interface TiledLayer { name?: string; data?: number[]; objects?: Array<{ x?: number; y?: number; width?: number; height?: number; name?: string }> }
interface TiledMap { width: number; height: number; layers?: TiledLayer[] }

const MAPS_DIR = join(__dirname, 'maps');
const maps = new Map<string, TiledMap>();
for (const file of readdirSync(MAPS_DIR)) {
  if (!file.endsWith('.json')) continue;
  const room = file.replace(/\.json$/, '');
  maps.set(room, JSON.parse(readFileSync(join(MAPS_DIR, file), 'utf8')));
}

/** Same logic as the real client-side check in
 *  apps/web/features/hackathon/components/Venue/VenueRenderer.tsx's
 *  isWalkable() — ported directly, not reinvented, so client and server agree
 *  on what "walkable" means. 0 = open floor in the ground layer's tile data. */
function isWalkable(mapData: TiledMap | undefined, x: unknown, y: unknown): boolean {
  // Non-finite/malformed coordinates (NaN comparisons are always false, so a
  // naive bounds check below would silently let e.g. `x: undefined` through
  // as "in bounds") — reject outright rather than let them slip past.
  if (typeof x !== 'number' || typeof y !== 'number' || !Number.isFinite(x) || !Number.isFinite(y)) return false;
  if (!mapData) return true; // room has no map data (e.g. a team room not yet authored) — don't block movement
  if (x < 0 || y < 0 || x >= mapData.width || y >= mapData.height) return false;
  const groundLayer = (mapData.layers || []).find((l) => l.name === 'ground');
  if (!groundLayer || !Array.isArray(groundLayer.data)) return true;
  return !groundLayer.data[y * mapData.width + x];
}

/** Real per-room spawn instead of the previous hardcoded {x:20,y:20} every
 *  avatar in every room landed on. Walks outward in a small ring search from
 *  a fixed anchor (map center — the real maps don't carry an explicit "spawn
 *  point" field, so this is the safest generic anchor without guessing at
 *  per-map authorial intent) until it finds a walkable, unoccupied tile.
 *  Not real pathfinding — deliberately simple per the plan's own scope. */
function findSafeSpawn(mapData: TiledMap | undefined, occupied: Set<string>): Position {
  const width = mapData?.width ?? 40;
  const height = mapData?.height ?? 30;
  const anchorX = Math.floor(width / 2);
  const anchorY = Math.floor(height / 2);

  const key = (x: number, y: number) => `${x},${y}`;
  const fits = (x: number, y: number) => isWalkable(mapData, x, y) && !occupied.has(key(x, y));

  if (fits(anchorX, anchorY)) return { x: anchorX, y: anchorY };

  for (let radius = 1; radius < Math.max(width, height); radius++) {
    for (let dx = -radius; dx <= radius; dx++) {
      for (let dy = -radius; dy <= radius; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue; // ring only, not the filled square
        const x = anchorX + dx;
        const y = anchorY + dy;
        if (fits(x, y)) return { x, y };
      }
    }
  }
  // Every tile in the room is walls or occupied — fall back to the anchor
  // rather than throwing; a visually-overlapping spawn is better than a
  // socket error kicking the participant out of the venue entirely.
  return { x: anchorX, y: anchorY };
}

async function verifyVenueToken(token: string): Promise<{ eventId: string; userId: string; role: string; teamId: string | null } | null> {
  try {
    const r = await fetch(`${UPSTREAM_EVENTS}/venue-tokens/verify?token=${encodeURIComponent(token)}`);
    if (!r.ok) return null;
    const data = (await r.json()) as { valid?: boolean; error?: string; event_id?: string; user_id?: string; role?: string; team_id?: string | null };
    if (!data.valid || !data.event_id || !data.user_id) return null;
    return { eventId: data.event_id, userId: data.user_id, role: data.role || 'PARTICIPANT', teamId: data.team_id || null };
  } catch {
    return null;
  }
}

// Real dynamic per-team room provisioning (2026-09-01,
// docs/hackathon-service-design.md "Venue Sizing" section's own recommended
// direction, executed here rather than left deferred). A client never
// requests a specific team's room — it requests the sentinel room name
// `TEAM_ROOM_SENTINEL`, and the server resolves the real target from the
// verified token's own `teamId` (never a client-supplied one), the same
// "never trust the client's own claim" pattern as role. This replaces the
// old 4 fixed, unlocked named rooms (team-room-swakopmund/luderitz/tsumeb/
// omaruru, still present as unused map files) with one generic template
// instantiated per real team_id — works for any number of teams, and is
// actually private since only members of that team ever resolve to that key.
const TEAM_ROOM_SENTINEL = 'team-room';
const TEAM_ROOM_TEMPLATE = 'team-room-template';
function teamRoomKeyFor(teamId: string): string {
  return `team-room:${teamId}`;
}
function isTeamRoomKey(room: string): boolean {
  return room.startsWith('team-room:');
}
/** The generic template map backs every dynamic team room — there is no
 *  per-team map file (that would be the old, unscalable design this
 *  replaces). */
function mapDataFor(room: string): TiledMap | undefined {
  return isTeamRoomKey(room) ? maps.get(TEAM_ROOM_TEMPLATE) : maps.get(room);
}

interface Position {
  x: number;
  y: number;
}

// Server-side enforcement of room access, mirroring the client-authored
// role_required on each room's portal object (apps/web/public/hackathon-venue-maps/*.json)
// — the portal gate on the client is UX only; this is the actual authority, the
// same "never trust the client's own claim" reasoning that drove the venue-token
// fix noted in handleJoin below.
const RESTRICTED_ROOMS: Record<string, string[]> = {
  brandberg: ['JUDGE', 'ORGANIZER'],
};

interface AvatarState {
  userId: string;
  eventId: string;
  room: string;
  position: Position;
  lastSeen: number;
  mediaEnabled: boolean;
  // Real, ephemeral, in-memory only (2026-09-01) — same durability class as
  // position/mediaEnabled above, not a new persisted concept. Defaults to
  // ACTIVE on join; a participant sets their own, never another's.
  status: 'ACTIVE' | 'BUSY' | 'AWAY';
}

const AVAILABILITY_STATUSES = ['ACTIVE', 'BUSY', 'AWAY'] as const;

@Injectable()
@WebSocketGateway({ cors: { origin: '*' } })
class VenueGateway implements OnGatewayDisconnect {
  @WebSocketServer() server!: Server;

  // Corrected 2026-09-01 (docs/hackathon-service-design.md, Schema
  // Reconciliation §2) — this map, and activeMediaPairs/pendingRemovals
  // below, used to be keyed by plain `room` name alone (e.g. 'lobby'), while
  // the socket.io broadcast channel was always correctly scoped as
  // `${eventId}:${room}`. Every event reuses the same fixed set of room
  // names, so two events live at the same time silently shared one
  // AvatarState roster per room name, and broadcastRoomState() filtered that
  // shared roster only by staleness, never by eventId — participants in
  // Event A's lobby received Event B's avatar positions and vice versa. Now
  // keyed on the composite roomKey() below everywhere a room is looked up.
  private rooms = new Map<string, Map<string, AvatarState>>();
  private roomKey(eventId: string, room: string): string {
    return `${eventId}::${room}`;
  }
  private readonly PROXIMITY_TILES = 2;
  // Tracks which (userA, userB) pairs currently have an active WebRTC peer
  // connection per room, so proximity-enter/leave only fire on actual state
  // transitions — not on every single move tick.
  private activeMediaPairs = new Map<string, Set<string>>();

  // Reconnect grace period (2026-09-01) — a prior version had NO disconnect
  // handling at all: a dropped connection (wifi blip, tab close) left the
  // avatar sitting in `rooms` forever, silently hidden from other clients
  // after 30s via broadcastRoomState's staleness filter but never actually
  // removed — an unbounded memory leak for anyone who genuinely left. This
  // gives a real, bounded grace window: the avatar stays in place, a brief
  // wifi drop and rejoin resumes at the same position instead of a fresh
  // spawn, and only after the window expires with no reconnect does the
  // avatar actually get removed and the departure broadcast.
  private readonly RECONNECT_GRACE_MS = 15_000;
  private pendingRemovals = new Map<string, ReturnType<typeof setTimeout>>(); // key: `${room}:${userId}`

  // Rate limiting (2026-09-01) — a prior version processed every 'move'/
  // 'interact' message with no throttle at all, so a buggy or malicious
  // client spamming either could flood every other client in the room via
  // broadcastRoomState on each one. Simple in-memory token bucket per
  // connection; a burst allowance plus a steady refill rate comfortably
  // covers real keyboard input (~10/sec at most) while bounding worst case.
  private rateLimitBuckets = new Map<string, { tokens: number; lastRefill: number }>(); // key: socket.id
  private readonly RATE_LIMIT_MAX_TOKENS = 20;
  private readonly RATE_LIMIT_REFILL_PER_SEC = 10;

  private checkRateLimit(socketId: string): boolean {
    const now = Date.now();
    let bucket = this.rateLimitBuckets.get(socketId);
    if (!bucket) {
      bucket = { tokens: this.RATE_LIMIT_MAX_TOKENS, lastRefill: now };
      this.rateLimitBuckets.set(socketId, bucket);
    }
    const elapsedSeconds = (now - bucket.lastRefill) / 1000;
    bucket.tokens = Math.min(this.RATE_LIMIT_MAX_TOKENS, bucket.tokens + elapsedSeconds * this.RATE_LIMIT_REFILL_PER_SEC);
    bucket.lastRefill = now;
    if (bucket.tokens < 1) return false;
    bucket.tokens -= 1;
    return true;
  }

  /** NestJS gateway lifecycle hook — fires on any socket disconnect (network
   *  drop, tab close, explicit client.close()), unlike the client-initiated
   *  'leave' message handleLeave() below responds to. */
  handleDisconnect(client: Socket) {
    const { eventId, room, userId } = client.data || {};
    if (!eventId || !room || !userId) return; // never completed a join
    this.rateLimitBuckets.delete(client.id);

    const key = `${eventId}:${room}:${userId}`;
    const timer = setTimeout(() => {
      this.pendingRemovals.delete(key);
      const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
      if (roomAvatars?.delete(userId)) {
        this.broadcastRoomState(room, eventId);
        void this.reconcileMediaPeers(eventId, room);
      }
    }, this.RECONNECT_GRACE_MS);
    this.pendingRemovals.set(key, timer);
  }

  @SubscribeMessage('join')
  async handleJoin(@MessageBody() data: { token: string; room?: string }, @ConnectedSocket() client: Socket) {
    // A prior version trusted a client-asserted {eventId, room, userId} with zero
    // verification — anyone could join any room claiming to be any user. Fixed
    // 2026-09-01: the client now sends only the opaque venue token issued by
    // hackathon-event-service's POST /events/:id/venue-tokens; eventId/userId/role
    // come from the server-side verification, never from the client's own claim.
    if (!data?.token) {
      return { error: 'token_required' };
    }
    const verified = await verifyVenueToken(data.token);
    if (!verified) {
      return { error: 'invalid_or_expired_venue_token' };
    }
    const { eventId, userId, role, teamId } = verified;
    const requestedRoom = data.room || 'lobby';

    // Real dynamic per-team room resolution (2026-09-01) — the client only
    // ever asks for the sentinel, never a specific team's room; the actual
    // target is derived from this socket's own verified teamId, so there is
    // no client-suppliable value that could ever resolve to another team's
    // room.
    let room: string;
    if (requestedRoom === TEAM_ROOM_SENTINEL) {
      if (!teamId) {
        return { error: 'no_team_assigned' };
      }
      room = teamRoomKeyFor(teamId);
    } else {
      room = requestedRoom;
    }

    const requiredRoles = RESTRICTED_ROOMS[room];
    if (requiredRoles && !requiredRoles.includes(role)) {
      return { error: `room_role_required:${requiredRoles.join(',')}` };
    }

    // A portal click re-emits 'join' with a new room on the same socket
    // (useVenue.changeRoom) rather than opening a second connection — if this
    // socket already belonged to a room, leave it cleanly first so the old
    // room's roster doesn't carry a ghost avatar until the 30s staleness
    // timeout, and so its remaining occupants see the departure immediately.
    const previousEventId = client.data.eventId as string | undefined;
    const previousRoom = client.data.room as string | undefined;
    if (previousRoom && previousEventId) {
      const previousRoomAvatars = this.rooms.get(this.roomKey(previousEventId, previousRoom));
      previousRoomAvatars?.delete(userId);
      client.leave(`${previousEventId}:${previousRoom}`);
      this.broadcastRoomState(previousRoom, previousEventId);
      await this.reconcileMediaPeers(previousEventId, previousRoom);
    }

    client.join(`${eventId}:${room}`);
    client.data.eventId = eventId;
    client.data.room = room;
    client.data.userId = userId;
    client.data.role = role;
    client.data.teamId = teamId;

    const key = this.roomKey(eventId, room);
    if (!this.rooms.has(key)) {
      this.rooms.set(key, new Map());
    }
    const roomAvatars = this.rooms.get(key)!;

    // Reconnect within the grace window (§ handleDisconnect above) — the
    // avatar record is still present (only the pending timer would remove
    // it), so resume at the same position instead of spawning fresh, and
    // cancel the pending removal so it doesn't fire after all.
    const pendingKey = `${eventId}:${room}:${userId}`;
    const pendingTimer = this.pendingRemovals.get(pendingKey);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      this.pendingRemovals.delete(pendingKey);
    }
    const resuming = roomAvatars.get(userId);

    // Real per-room spawn (2026-09-01) — every avatar previously landed on the
    // exact same hardcoded {x:20,y:20} in every room regardless of that room's
    // actual layout, stacking every new arrival on one tile. Now resolved
    // against the room's real map data and the tiles other avatars already
    // occupy.
    const occupied = new Set(
      Array.from(roomAvatars.values())
        .filter((a) => a.userId !== userId)
        .map((a) => `${a.position.x},${a.position.y}`),
    );
    const spawn = resuming ? resuming.position : findSafeSpawn(mapDataFor(room), occupied);
    roomAvatars.set(userId, {
      userId,
      eventId,
      room,
      position: spawn,
      lastSeen: Date.now(),
      mediaEnabled: resuming?.mediaEnabled ?? false,
      status: resuming?.status ?? 'ACTIVE',
    });

    this.broadcastRoomState(room, eventId);
    await this.reconcileMediaPeers(eventId, room);
    await this.persistEngagement(eventId, userId, room, 'join');
    return { status: 'joined', room, role, userId };
  }

  /** Real availability status (2026-09-01) — a participant sets their own
   *  ACTIVE/BUSY/AWAY, broadcast the same way position already is. Ephemeral,
   *  in-memory, same durability as mediaEnabled — no new table, no
   *  persistence, matching this codebase's existing pattern for anything
   *  that's presence rather than a record. */
  @SubscribeMessage('set-status')
  async handleSetStatus(@MessageBody() data: { status: string }, @ConnectedSocket() client: Socket) {
    const { eventId, room, userId } = client.data;
    if (!AVAILABILITY_STATUSES.includes(data?.status as (typeof AVAILABILITY_STATUSES)[number])) {
      return { error: 'invalid_status', valid: AVAILABILITY_STATUSES };
    }
    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    const avatar = roomAvatars?.get(userId);
    if (!avatar) return { error: 'not_joined' };
    avatar.status = data.status as AvatarState['status'];
    this.broadcastRoomState(room, eventId);
    return { status: 'ok', availability: avatar.status };
  }

  /** Real "wave" nudge (2026-09-01) — a lightweight social gesture, the same
   *  ephemeral socket-relay-only shape as proximity chat/whiteboard: no DB
   *  write, no persistence, delivered only if the target is still connected
   *  to this same event right now. */
  @SubscribeMessage('wave')
  async handleWave(@MessageBody() data: { target_user_id: string }, @ConnectedSocket() client: Socket) {
    if (!this.checkRateLimit(client.id)) return { error: 'rate_limited' };
    if (client.data.role === 'SPECTATOR') return { error: 'spectator_read_only' };
    const { eventId, userId } = client.data;
    if (!data?.target_user_id || data.target_user_id === userId) return { error: 'invalid_target' };

    const targetSockets = await this.findEventSocketsByUserId(eventId, data.target_user_id);
    if (targetSockets.length === 0) return { error: 'target_not_connected' };
    for (const s of targetSockets) s.emit('waved-at', { from_user_id: userId, timestamp: Date.now() });
    return { status: 'waved' };
  }

  @SubscribeMessage('move')
  async handleMove(@MessageBody() position: Position, @ConnectedSocket() client: Socket) {
    if (!this.checkRateLimit(client.id)) return { error: 'rate_limited' };
    // Server-side spectator enforcement (2026-09-01) — the client's own
    // useVenue({ readOnly: true }) already suppresses this emit for
    // /spectate, but that's UX only; a SPECTATOR-role token (see
    // hackathon-event-service's venue-tokens endpoint) is rejected here too,
    // same "never trust the client alone" pattern as the wall/bounds check
    // right below.
    if (client.data.role === 'SPECTATOR') return { error: 'spectator_read_only' };

    const { eventId, room, userId } = client.data;
    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    if (!roomAvatars) return { error: 'room_not_found' };

    const avatar = roomAvatars.get(userId);
    if (!avatar) return { error: 'not_joined' };

    // Server-side movement trust (2026-09-01) — a prior version applied
    // whatever {x,y} the client sent with zero validation: no bounds check,
    // no wall check, no distance check, so any client (not just the real UI)
    // could teleport anywhere or walk through walls. The client's own
    // isWalkable() check in VenueRenderer.tsx is UX only; this is the actual
    // authority, mirroring the venue-token fix's same "never trust the
    // client's own claim" reasoning.
    const dx = Math.abs((position?.x ?? NaN) - avatar.position.x);
    const dy = Math.abs((position?.y ?? NaN) - avatar.position.y);
    const isSingleOrthogonalStep = dx + dy === 1;
    const walkable = isWalkable(mapDataFor(room), position?.x, position?.y);

    if (!isSingleOrthogonalStep || !walkable) {
      // Reject to the sender only — never broadcast a move that didn't
      // happen. Carries the avatar's real current position so a client that
      // predicted optimistically (or bypassed the UI's own wall check) snaps
      // back instead of visually desyncing from the server's truth.
      client.emit('movement-rejected', { x: avatar.position.x, y: avatar.position.y });
      return { status: 'rejected', position: avatar.position };
    }

    avatar.position = position;
    avatar.lastSeen = Date.now();
    this.broadcastRoomState(room, eventId);
    await this.reconcileMediaPeers(eventId, room);
    return { status: 'moved', position };
  }

  /**
   * Proximity video/voice (2026-09-01): P2P mesh WebRTC, not an SFU — the
   * standard, correct architecture for small ad-hoc clusters (Gather.town-style
   * proximity groups are typically 2-6 people; mesh scales fine at that size,
   * an SFU only earns its complexity for larger many-to-many conferences). This
   * service never touches media itself — it only relays signaling (offer/answer/
   * ICE candidates) between two browsers that then connect directly to each
   * other. No TURN relay is configured (STUN-only, via public Google/Cloudflare
   * STUN servers on the client): STUN alone typically resolves 80-90% of peer
   * pairs directly; the remainder (largely symmetric-NAT/restrictive corporate
   * networks) will fail to connect without a TURN relay. That is a real, known,
   * disclosed limitation — not silently swallowed — not a blocker for the
   * common case.
   *
   * Opts in only pairs where BOTH users have enabled media (media-toggle) AND
   * are within proximity range; the lower-sorted userId is always the
   * deterministic initiator so both sides never race to send an offer at once.
   */
  @SubscribeMessage('media-toggle')
  async handleMediaToggle(@MessageBody() data: { enabled: boolean }, @ConnectedSocket() client: Socket) {
    if (client.data.role === 'SPECTATOR') return { error: 'spectator_read_only' };
    const { eventId, room, userId } = client.data;
    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    const avatar = roomAvatars?.get(userId);
    if (!avatar) return { error: 'not_joined' };
    avatar.mediaEnabled = Boolean(data?.enabled);
    await this.reconcileMediaPeers(eventId, room);
    return { status: 'ok', mediaEnabled: avatar.mediaEnabled };
  }

  /** Relays WebRTC signaling to one specific peer — this service never inspects
   *  or touches the SDP/ICE payload, just forwards it to the named recipient in
   *  the same room. */
  @SubscribeMessage('webrtc-signal')
  async handleWebrtcSignal(
    @MessageBody() data: { targetUserId: string; type: 'offer' | 'answer' | 'candidate'; payload: unknown },
    @ConnectedSocket() client: Socket,
  ) {
    const { eventId, room, userId } = client.data;
    if (!data?.targetUserId || !data?.type) return { error: 'invalid_signal' };
    const sockets = await this.server.in(`${eventId}:${room}`).fetchSockets();
    const target = sockets.find((s) => s.data.userId === data.targetUserId);
    if (!target) return { error: 'peer_not_in_room' };
    target.emit('webrtc-signal', { fromUserId: userId, type: data.type, payload: data.payload });
    return { status: 'relayed' };
  }

  private async reconcileMediaPeers(eventId: string, room: string) {
    const key = this.roomKey(eventId, room);
    const roomAvatars = this.rooms.get(key);
    if (!roomAvatars) return;
    const pairKey = (a: string, b: string) => [a, b].sort().join(':');
    const current = this.activeMediaPairs.get(key) || new Set<string>();
    const next = new Set<string>();

    const avatars = Array.from(roomAvatars.values()).filter((a) => a.mediaEnabled);
    for (let i = 0; i < avatars.length; i++) {
      for (let j = i + 1; j < avatars.length; j++) {
        const a = avatars[i];
        const b = avatars[j];
        if (this.withinProximity(a.position, b.position)) {
          next.add(pairKey(a.userId, b.userId));
        }
      }
    }

    const sockets = await this.server.in(`${eventId}:${room}`).fetchSockets();
    const socketByUserId = new Map(sockets.map((s) => [s.data.userId as string, s]));

    for (const key of next) {
      if (current.has(key)) continue; // already connected, nothing to do
      const [a, b] = key.split(':'); // sorted — `a` is always the deterministic initiator
      socketByUserId.get(a)?.emit('webrtc-peer-join', { peerUserId: b, initiator: true });
      socketByUserId.get(b)?.emit('webrtc-peer-join', { peerUserId: a, initiator: false });
    }
    for (const key of current) {
      if (next.has(key)) continue; // still in range, nothing to do
      const [a, b] = key.split(':');
      socketByUserId.get(a)?.emit('webrtc-peer-leave', { peerUserId: b });
      socketByUserId.get(b)?.emit('webrtc-peer-leave', { peerUserId: a });
    }

    this.activeMediaPairs.set(key, next);
  }

  @SubscribeMessage('interact')
  async handleInteract(@MessageBody() data: { objectId: number }, @ConnectedSocket() client: Socket) {
    if (!this.checkRateLimit(client.id)) return { error: 'rate_limited' };
    if (client.data.role === 'SPECTATOR') return { error: 'spectator_read_only' };

    const { eventId, room, userId } = client.data;
    client.to(`${eventId}:${room}`).emit('interaction', {
      userId,
      objectId: data.objectId,
      timestamp: Date.now(),
    });
    await this.persistEngagement(eventId, userId, room, 'interact', data.objectId);
    return { status: 'interacted', objectId: data.objectId };
  }

  /** Proximity-scoped chat — Gather.town's actual model is "hear nearby
   *  conversations" (proximity audio/video); this is the text equivalent of that,
   *  not a global broadcast. Real WebRTC proximity audio/video is NOT built —
   *  that needs a media SFU (mediasoup) and TURN/STUN infra, its own multi-day
   *  build and security review, same reasoning as why this codebase hasn't rushed
   *  Docker-socket workspace provisioning into existence either. This closes what
   *  IS closeable without that infra: only avatars within PROXIMITY_TILES see
   *  each other's messages, same as they'd only see each other's avatar move.
   *  A sender always sees their own message regardless of distance. */
  @SubscribeMessage('chat')
  async handleChat(@MessageBody() data: { text: string }, @ConnectedSocket() client: Socket) {
    const { eventId, room, userId } = client.data;
    if (!eventId || !room || !userId) {
      return { error: 'not_joined' };
    }
    if (client.data.role === 'SPECTATOR') return { error: 'spectator_read_only' };
    const text = String(data?.text || '').trim().slice(0, 500);
    if (!text) {
      return { error: 'empty_message' };
    }
    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    const sender = roomAvatars?.get(userId);
    const message = { userId, text, timestamp: Date.now() };

    const sockets = await this.server.in(`${eventId}:${room}`).fetchSockets();
    for (const s of sockets) {
      const recipientUserId = s.data.userId as string | undefined;
      if (recipientUserId === userId) {
        s.emit('chat_message', { ...message, proximity: 'self' });
        continue;
      }
      const recipient = recipientUserId ? roomAvatars?.get(recipientUserId) : undefined;
      const inRange = sender && recipient ? this.withinProximity(sender.position, recipient.position) : false;
      if (inRange) {
        s.emit('chat_message', { ...message, proximity: 'nearby' });
      }
    }

    await this.persistEngagement(eventId, userId, room, 'chat', undefined, { text });
    return { status: 'sent' };
  }

  /**
   * Persistent chat (2026-09-01) — team and mentor-DM channels, per
   * 0066_hackathon_chat.sql. Distinct from handleChat above, which is
   * ephemeral proximity ("nearby") chat and stays that way (never persisted,
   * matches the whiteboard precedent). This one persists to Postgres and
   * reaches recipients regardless of which room they're currently in (unlike
   * proximity chat, which is necessarily room- and distance-scoped) — team
   * chat and mentor DMs don't care where in the venue either party is
   * standing.
   */
  @SubscribeMessage('team_chat_send')
  async handleTeamChatSend(
    @MessageBody() data: { channel_type: 'TEAM' | 'MENTOR_DM'; team_id?: string; peer_user_id?: string; body: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (!this.checkRateLimit(client.id)) return { error: 'rate_limited' };

    const { eventId, userId } = client.data;
    if (!eventId || !userId) return { error: 'not_joined' };

    const body = String(data?.body || '').trim().slice(0, 500);
    if (!body) return { error: 'empty_message' };
    if (data.channel_type !== 'TEAM' && data.channel_type !== 'MENTOR_DM') return { error: 'invalid_channel_type' };

    const pool = getPool();
    const eventRow = await pool.query(`SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`, [eventId]);
    if (eventRow.rowCount === 0) return { error: 'event_not_found' };
    const orgId = eventRow.rows[0].org_id;

    let channelId: string;
    let recipientUserIds: string[];

    if (data.channel_type === 'TEAM') {
      if (!data.team_id) return { error: 'team_id_required' };
      const membersRes = await fetch(`${UPSTREAM_TEAMS}/teams/${data.team_id}/members`).catch(() => null);
      const membersData = membersRes && membersRes.ok ? ((await membersRes.json()) as { members?: Array<{ user_id: string }> }) : null;
      const memberIds = (membersData?.members || []).map((m) => m.user_id);
      if (!memberIds.includes(userId)) return { error: 'not_a_team_member' };
      recipientUserIds = memberIds;

      const existing = await pool.query(
        `SELECT id FROM hackathon_chat_channels WHERE team_id = $1 AND channel_type = 'TEAM' AND deleted_at IS NULL`,
        [data.team_id],
      );
      if (existing.rowCount && existing.rowCount > 0) {
        channelId = existing.rows[0].id;
      } else {
        channelId = randomUUID();
        await pool.query(
          `INSERT INTO hackathon_chat_channels (id, org_id, event_id, channel_type, team_id) VALUES ($1, $2, $3, 'TEAM', $4)`,
          [channelId, orgId, eventId, data.team_id],
        );
      }
    } else {
      if (!data.peer_user_id) return { error: 'peer_user_id_required' };
      const [participantA, participantB] = [userId, data.peer_user_id].sort();
      recipientUserIds = [userId, data.peer_user_id];

      const existing = await pool.query(
        `SELECT id FROM hackathon_chat_channels
         WHERE event_id = $1 AND channel_type = 'MENTOR_DM'
           AND participant_a_user_id = $2 AND participant_b_user_id = $3 AND deleted_at IS NULL`,
        [eventId, participantA, participantB],
      );
      if (existing.rowCount && existing.rowCount > 0) {
        channelId = existing.rows[0].id;
      } else {
        channelId = randomUUID();
        await pool.query(
          `INSERT INTO hackathon_chat_channels (id, org_id, event_id, channel_type, participant_a_user_id, participant_b_user_id)
           VALUES ($1, $2, $3, 'MENTOR_DM', $4, $5)`,
          [channelId, orgId, eventId, participantA, participantB],
        );
      }
    }

    const messageId = randomUUID();
    const sentAt = new Date().toISOString();
    await pool.query(
      `INSERT INTO hackathon_chat_messages (id, org_id, channel_id, sender_user_id, body) VALUES ($1, $2, $3, $4, $5)`,
      [messageId, orgId, channelId, userId, body],
    );

    const outgoing = {
      id: messageId,
      channel_type: data.channel_type,
      channel_id: channelId,
      sender_user_id: userId,
      body,
      sent_at: sentAt,
    };

    // Recipients may be in any room (or no room) of this event's venue — unlike
    // proximity chat, team/mentor chat isn't room-scoped, so this searches all
    // of the event's connected sockets rather than one room's.
    const eventSockets = await this.server.fetchSockets();
    for (const s of eventSockets) {
      if (s.data.eventId === eventId && recipientUserIds.includes(s.data.userId)) {
        s.emit('team_chat_message', outgoing);
      }
    }

    return { status: 'sent', channel_id: channelId };
  }

  private withinProximity(a: Position, b: Position): boolean {
    return Math.abs(a.x - b.x) <= this.PROXIMITY_TILES && Math.abs(a.y - b.y) <= this.PROXIMITY_TILES;
  }

  @SubscribeMessage('leave')
  async handleLeave(@ConnectedSocket() client: Socket) {
    const { eventId, room, userId } = client.data;
    // An explicit leave is a clean, intentional departure — remove immediately
    // rather than waiting out the reconnect grace window that only applies to
    // an unexpected disconnect (handleDisconnect above).
    const pendingKey = `${eventId}:${room}:${userId}`;
    const pendingTimer = this.pendingRemovals.get(pendingKey);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      this.pendingRemovals.delete(pendingKey);
    }
    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    if (roomAvatars) {
      roomAvatars.delete(userId);
      this.broadcastRoomState(room, eventId);
      await this.reconcileMediaPeers(eventId, room);
    }
    client.leave(`${eventId}:${room}`);
    return { status: 'left' };
  }

  /**
   * Real organizer moderation (2026-09-01) — a prior "Moderation" panel in the
   * pasted design blueprint called nonexistent `/moderation/mute`/`/kick` HTTP
   * endpoints; no backend for either existed anywhere. This is the real
   * implementation: server-authoritative (never a client-hidden button — the
   * role check happens here, same "never trust the client's own claim"
   * pattern as RESTRICTED_ROOMS and the venue-token check), socket-based
   * since moderation targets a live connection, not a REST resource.
   */
  private findEventSocketsByUserId(eventId: string, userId: string) {
    return this.server.fetchSockets().then((sockets) => sockets.filter((s) => s.data.eventId === eventId && s.data.userId === userId));
  }

  @SubscribeMessage('moderation-mute')
  async handleModerationMute(@MessageBody() data: { target_user_id: string }, @ConnectedSocket() client: Socket) {
    const { eventId, room, role } = client.data;
    if (role !== 'ORGANIZER') return { error: 'organizer_role_required' };
    if (!data?.target_user_id) return { error: 'target_user_id_required' };

    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    const target = roomAvatars?.get(data.target_user_id);
    if (!target) return { error: 'target_not_in_room' };
    target.mediaEnabled = false;

    const targetSockets = await this.findEventSocketsByUserId(eventId, data.target_user_id);
    for (const s of targetSockets) s.emit('moderation-muted', { by: client.data.userId });
    await this.reconcileMediaPeers(eventId, room);
    return { status: 'muted', target_user_id: data.target_user_id };
  }

  @SubscribeMessage('moderation-kick')
  async handleModerationKick(@MessageBody() data: { target_user_id: string }, @ConnectedSocket() client: Socket) {
    const { eventId, role } = client.data;
    if (role !== 'ORGANIZER') return { error: 'organizer_role_required' };
    if (!data?.target_user_id) return { error: 'target_user_id_required' };
    if (data.target_user_id === client.data.userId) return { error: 'cannot_kick_self' };

    const targetSockets = await this.findEventSocketsByUserId(eventId, data.target_user_id);
    for (const s of targetSockets) {
      const targetRoom = s.data.room as string | undefined;
      s.emit('moderation-kicked', { by: client.data.userId });
      // Clean removal, same path as an explicit leave — no reconnect grace
      // window for an organizer-initiated kick.
      if (targetRoom) {
        const pendingKey = `${eventId}:${targetRoom}:${data.target_user_id}`;
        const pendingTimer = this.pendingRemovals.get(pendingKey);
        if (pendingTimer) {
          clearTimeout(pendingTimer);
          this.pendingRemovals.delete(pendingKey);
        }
        this.rooms.get(this.roomKey(eventId, targetRoom))?.delete(data.target_user_id);
        this.broadcastRoomState(targetRoom, eventId);
        await this.reconcileMediaPeers(eventId, targetRoom);
      }
      s.disconnect(true);
    }
    return { status: 'kicked', target_user_id: data.target_user_id };
  }

  private broadcastRoomState(room: string, eventId: string) {
    const roomAvatars = this.rooms.get(this.roomKey(eventId, room));
    if (!roomAvatars) return;

    const avatars = Array.from(roomAvatars.values()).filter((a) => Date.now() - a.lastSeen < 30000);
    this.server.to(`${eventId}:${room}`).emit('position_update', {
      room,
      avatars: avatars.map((a) => ({
        userId: a.userId,
        position: a.position,
        status: a.status,
      })),
    });
  }

  // Real organizer room-occupancy (2026-09-01, Schema Reconciliation §2) —
  // reads this gateway's own live in-memory roster directly rather than the
  // append-only gamification.venue_engagement log, since that log has no
  // "still present" signal (no leave events are logged, only join/interact/
  // chat), while `rooms` is exactly the authoritative live state
  // broadcastRoomState() already trusts. Excludes the same 30s-stale avatars
  // broadcastRoomState() excludes, so a count here always matches what a
  // participant in that room would actually see.
  getOccupancy(eventId: string): Array<{ room: string; count: number }> {
    const prefix = this.roomKey(eventId, '');
    const out: Array<{ room: string; count: number }> = [];
    for (const [key, avatars] of this.rooms.entries()) {
      if (!key.startsWith(prefix)) continue;
      const room = key.slice(prefix.length);
      const count = Array.from(avatars.values()).filter((a) => Date.now() - a.lastSeen < 30000).length;
      if (count > 0) out.push({ room, count });
    }
    return out;
  }

  private async persistEngagement(
    eventId: string,
    userId: string | undefined,
    room: string,
    action: string,
    objectId?: number,
    metadata?: Record<string, unknown>,
  ): Promise<boolean> {
    const pool = getPool();
    const event = await pool.query(`SELECT org_id FROM hackathon_events WHERE id = $1 AND deleted_at IS NULL`, [eventId]);
    if (event.rowCount === 0) return false;
    const orgId = event.rows[0].org_id;
    await pool.query(
      `INSERT INTO gamification.venue_engagement (id, org_id, event_id, user_id, room, action, object_id, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [randomUUID(), orgId, eventId, userId || null, room, action, objectId || null, JSON.stringify(metadata || {})],
    );
    return true;
  }
}

@Controller()
class HealthController {
  @Get('health')
  health() {
    return { status: 'ok', service: 'venue-websocket-service', port: 3046 };
  }
}

/** Real HTTP surface for persistent chat (2026-09-01) — history load on tab
 *  open and channel lookup, since the socket handler above only covers
 *  sending. Read at `/venue-websocket/chat/...` through the gateway. */
@Controller()
class ChatController {
  @Get('chat/channels/:channelId/messages')
  async listMessages(@Param('channelId') channelId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id, sender_user_id, body, created_at FROM hackathon_chat_messages
       WHERE channel_id = $1 AND deleted_at IS NULL ORDER BY created_at`,
      [channelId],
    );
    return { channel_id: channelId, messages: rows };
  }

  /** Team channels are created lazily on first message (see
   *  handleTeamChatSend) — this returns null until someone has sent one,
   *  which is the correct "no history yet" state for the client to render. */
  @Get('chat/team/:teamId/channel')
  async getTeamChannel(@Param('teamId') teamId: string) {
    const pool = getPool();
    const { rows } = await pool.query(
      `SELECT id FROM hackathon_chat_channels WHERE team_id = $1 AND channel_type = 'TEAM' AND deleted_at IS NULL`,
      [teamId],
    );
    return { team_id: teamId, channel_id: rows[0]?.id || null };
  }
}

/** Real HTTP surface for organizer room occupancy (2026-09-01, Schema
 *  Reconciliation §2) — replaces the previously dead `@Post('engagement')`
 *  handler on VenueGateway itself (that class is registered only as a
 *  `provider`, never a `controller`, so NestJS never wired HTTP routes for
 *  it at all). This controller is injected the gateway instance instead and
 *  reads its live roster through the real `getOccupancy()` method. */
@Controller()
class OccupancyController {
  constructor(private readonly gateway: VenueGateway) {}

  @Get('events/:eventId/occupancy')
  getOccupancy(@Param('eventId') eventId: string) {
    return { event_id: eventId, rooms: this.gateway.getOccupancy(eventId) };
  }
}

@Module({ controllers: [HealthController, ChatController, OccupancyController], providers: [VenueGateway] })
class AppModule {}

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.enableCors();
  await app.listen(3046, '0.0.0.0');
  console.log('venue-websocket-service listening on 3046');
}
bootstrap();
