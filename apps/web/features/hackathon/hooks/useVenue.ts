'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { io, type Socket } from 'socket.io-client';

export type AvailabilityStatus = 'ACTIVE' | 'BUSY' | 'AWAY';

type VenueState =
  | { status: 'disconnected' }
  | { status: 'connecting' }
  | {
      status: 'connected';
      room: string;
      role: string;
      avatarPosition: { x: number; y: number };
      availability: AvailabilityStatus;
      nearbyUsers: Array<{ userId: string; position: { x: number; y: number }; availability: AvailabilityStatus }>;
    }
  | { status: 'error'; message: string };

export type WaveEvent = { fromUserId: string; timestamp: number };

const VENUE_WS_URL = process.env.NEXT_PUBLIC_VENUE_WEBSOCKET_URL || 'http://localhost:3046';

// Public STUN servers only — no TURN relay is configured. STUN alone resolves the
// large majority of peer pairs directly (open networks, most home/office NATs);
// peers behind symmetric/restrictive NATs (roughly the last 10-20% of pairs,
// per published WebRTC connectivity data) won't complete a direct P2P connection
// without a TURN relay. That's a real, disclosed limitation of not running our
// own TURN infrastructure — not silently hidden. Two providers, not one, for
// resilience if either public server is unreachable.
const ICE_SERVERS: RTCIceServer[] = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export type ChatMessage = { userId: string; text: string; timestamp: number; proximity: 'self' | 'nearby' };

// Persistent team/mentor-DM chat (2026-09-01, 0066_hackathon_chat.sql) — distinct
// from the ephemeral proximity ChatMessage above. Shares this hook's one socket
// connection rather than opening a second one, same reasoning as sendChat.
export type TeamChatMessage = {
  id: string;
  channel_type: 'TEAM' | 'MENTOR_DM';
  channel_id: string;
  sender_user_id: string;
  body: string;
  sent_at: string;
};

type PeerConn = { pc: RTCPeerConnection; pendingCandidates: RTCIceCandidateInit[] };

/**
 * Proximity video/voice — P2P mesh WebRTC (2026-09-01). This service's own
 * comment block (venue-websocket-service main.ts) explains why mesh, not an SFU:
 * Gather.town-style proximity clusters are small (2-6 people), which is exactly
 * the case mesh WebRTC is the standard fit for. venue-websocket-service only
 * relays signaling (webrtc-peer-join/leave, webrtc-signal) — media flows
 * directly between browsers once connected, never through the server.
 */
// `readOnly` suppresses move/interact/chat/media emits on this client for
// /spectate. It's UX-layer only, same as VenueRenderer's own isWalkable()
// check — the real authority is server-side now too: a SPECTATOR-role token
// (hackathon-event-service's venue-tokens endpoint, requested via
// useVenueToken's `spectate: true`) gets those same events rejected by
// venue-websocket-service regardless of what this flag does. Kept here as a
// defense-in-depth suppression, not the only thing standing between a
// spectator and a real move.
export function useVenue(eventId: string, token: string, options?: { readOnly?: boolean }) {
  const readOnly = options?.readOnly ?? false;
  const [state, setState] = useState<VenueState>({ status: 'disconnected' });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [teamChatMessages, setTeamChatMessages] = useState<TeamChatMessage[]>([]);
  const [mediaEnabled, setMediaEnabled] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  // Real organizer moderation (2026-09-01) — surfaced to the target only; the
  // server (not this client) decides who's allowed to mute/kick, same
  // never-trust-the-client pattern as everything else in this hook.
  const [moderationNotice, setModerationNotice] = useState<string | null>(null);
  // Real "wave" nudge (2026-09-01) — ephemeral, socket-relay only, same shape
  // as proximity chat. Auto-expires after a few seconds so a toast doesn't
  // linger; matches the pattern MediaPanel's "started talking nearby"
  // announcement already established.
  const [waves, setWaves] = useState<WaveEvent[]>([]);
  const socketRef = useRef<Socket | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, PeerConn>>(new Map());
  const selfUserIdRef = useRef<string | null>(null);

  const closePeer = useCallback((peerUserId: string) => {
    const entry = peersRef.current.get(peerUserId);
    if (entry) {
      entry.pc.close();
      peersRef.current.delete(peerUserId);
    }
    setRemoteStreams((prev) => {
      if (!(peerUserId in prev)) return prev;
      const next = { ...prev };
      delete next[peerUserId];
      return next;
    });
  }, []);

  const createPeerConnection = useCallback(
    (peerUserId: string, initiator: boolean) => {
      const socket = socketRef.current;
      if (!socket) return;
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const entry: PeerConn = { pc, pendingCandidates: [] };
      peersRef.current.set(peerUserId, entry);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          socket.emit('webrtc-signal', { targetUserId: peerUserId, type: 'candidate', payload: e.candidate.toJSON() });
        }
      };

      pc.ontrack = (e) => {
        setRemoteStreams((prev) => ({ ...prev, [peerUserId]: e.streams[0] }));
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          closePeer(peerUserId);
        }
      };

      if (initiator) {
        pc.onnegotiationneeded = async () => {
          try {
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('webrtc-signal', { targetUserId: peerUserId, type: 'offer', payload: offer });
          } catch {
            // best-effort — a failed negotiation just means this pair doesn't connect
          }
        };
      }

      return entry;
    },
    [closePeer],
  );

  useEffect(() => {
    if (!eventId || !token) return;
    setState({ status: 'connecting' });
    setMessages([]);
    const socket = io(VENUE_WS_URL, { transports: ['websocket'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join', { token, room: 'lobby' }, (ack: { error?: string; room?: string; role?: string; userId?: string }) => {
        if (ack?.error) {
          setState({ status: 'error', message: ack.error });
          return;
        }
        selfUserIdRef.current = ack.userId || null;
        setState({
          status: 'connected',
          room: ack.room || 'lobby',
          role: ack.role || 'PARTICIPANT',
          avatarPosition: { x: 20, y: 20 },
          availability: 'ACTIVE',
          nearbyUsers: [],
        });
      });
    });

    // The server's roster (position_update) includes our own avatar alongside
    // everyone else's — it's the authoritative source for both, so this is the
    // only place avatarPosition ever changes (no client-side prediction: the
    // round trip is local-network-fast and keeping the server as sole source of
    // truth avoids the two ever disagreeing).
    socket.on('position_update', (data: { avatars?: Array<{ userId: string; position: { x: number; y: number }; status?: AvailabilityStatus }> }) => {
      const avatars = data.avatars || [];
      const selfId = selfUserIdRef.current;
      const self = selfId ? avatars.find((a) => a.userId === selfId) : undefined;
      const others = selfId ? avatars.filter((a) => a.userId !== selfId) : avatars;
      setState((prev) =>
        prev.status !== 'connected'
          ? prev
          : {
              ...prev,
              avatarPosition: self ? self.position : prev.avatarPosition,
              availability: self?.status || prev.availability,
              nearbyUsers: others.map((a) => ({ userId: a.userId, position: a.position, availability: a.status || 'ACTIVE' })),
            },
      );
    });

    // Real "wave" nudge — auto-clears after 5s so it reads as a toast, not a
    // permanent log.
    socket.on('waved-at', (data: { from_user_id: string; timestamp: number }) => {
      const wave = { fromUserId: data.from_user_id, timestamp: data.timestamp };
      setWaves((prev) => [...prev, wave]);
      setTimeout(() => {
        setWaves((prev) => prev.filter((w) => w !== wave));
      }, 5000);
    });

    // Server-side movement trust (2026-09-01) — the server now validates every
    // move (bounds, wall/collision, single-tile step) and emits this to the
    // sender only when it rejects one, carrying the avatar's real current
    // position. This client does no optimistic local prediction (see the
    // comment above), so a rejection is already inherently safe from visual
    // desync — this handler exists to stay correct if prediction is ever
    // added later, and as a hook point for rejection feedback (e.g. a bump
    // animation) rather than silently doing nothing on an invalid keypress.
    socket.on('movement-rejected', (position: { x: number; y: number }) => {
      setState((prev) => (prev.status !== 'connected' ? prev : { ...prev, avatarPosition: position }));
    });

    socket.on('chat_message', (msg: ChatMessage) => {
      setMessages((prev) => [...prev.slice(-99), msg]);
    });

    socket.on('team_chat_message', (msg: TeamChatMessage) => {
      setTeamChatMessages((prev) => [...prev.slice(-199), msg]);
    });

    socket.on('moderation-muted', () => {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
      for (const peerUserId of Array.from(peersRef.current.keys())) closePeer(peerUserId);
      setMediaEnabled(false);
      setModerationNotice('An organizer turned off your camera/mic.');
    });

    socket.on('moderation-kicked', () => {
      // The server disconnects this socket right after emitting this — the
      // existing 'disconnect' handler below drives state to 'disconnected';
      // this only sets the notice so the UI can explain why.
      setModerationNotice('You were removed from the venue by an organizer.');
    });

    socket.on('webrtc-peer-join', ({ peerUserId, initiator }: { peerUserId: string; initiator: boolean }) => {
      createPeerConnection(peerUserId, initiator);
    });

    socket.on('webrtc-peer-leave', ({ peerUserId }: { peerUserId: string }) => {
      closePeer(peerUserId);
    });

    socket.on(
      'webrtc-signal',
      async ({ fromUserId, type, payload }: { fromUserId: string; type: 'offer' | 'answer' | 'candidate'; payload: unknown }) => {
        let entry = peersRef.current.get(fromUserId);
        if (!entry) {
          // An offer arrived before our own webrtc-peer-join callback ran — create
          // the (non-initiator) connection now rather than dropping the offer.
          entry = createPeerConnection(fromUserId, false);
        }
        if (!entry) return;
        const { pc } = entry;
        try {
          if (type === 'offer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
            for (const c of entry.pendingCandidates) await pc.addIceCandidate(new RTCIceCandidate(c));
            entry.pendingCandidates = [];
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socketRef.current?.emit('webrtc-signal', { targetUserId: fromUserId, type: 'answer', payload: answer });
          } else if (type === 'answer') {
            await pc.setRemoteDescription(new RTCSessionDescription(payload as RTCSessionDescriptionInit));
            for (const c of entry.pendingCandidates) await pc.addIceCandidate(new RTCIceCandidate(c));
            entry.pendingCandidates = [];
          } else if (type === 'candidate') {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(payload as RTCIceCandidateInit));
            } else {
              entry.pendingCandidates.push(payload as RTCIceCandidateInit);
            }
          }
        } catch {
          // best-effort signaling — a dropped candidate/offer just degrades that pair's connection
        }
      },
    );

    socket.on('connect_error', (err: Error) => setState({ status: 'error', message: err.message }));
    socket.on('disconnect', () => setState((prev) => (prev.status === 'disconnected' ? prev : { status: 'disconnected' })));

    return () => {
      for (const peerUserId of Array.from(peersRef.current.keys())) closePeer(peerUserId);
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
      socket.disconnect();
      socketRef.current = null;
      selfUserIdRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- createPeerConnection/closePeer are stable across the connection's lifetime
  }, [eventId, token]);

  const interact = useCallback((objectId: number) => {
    if (readOnly) return;
    socketRef.current?.emit('interact', { objectId });
  }, [readOnly]);

  const moveTo = useCallback((x: number, y: number) => {
    if (readOnly) return;
    socketRef.current?.emit('move', { x, y });
  }, [readOnly]);

  // Portal navigation: re-emits 'join' with a new room on the SAME socket
  // (server-side handleJoin now cleans up the previous room's roster on this
  // exact flow — see venue-websocket-service/src/main.ts) rather than opening a
  // second connection. The server enforces room_required roles authoritatively;
  // this can still return a role_required error even if the calling UI already
  // pre-checked it against venue.state.role, same defense-in-depth pattern as
  // the venue token itself.
  const changeRoom = useCallback(
    (room: string) => {
      const socket = socketRef.current;
      if (!socket) return;
      setState({ status: 'connecting' });
      socket.emit('join', { token, room }, (ack: { error?: string; room?: string; role?: string; userId?: string }) => {
        if (ack?.error) {
          setState({ status: 'error', message: ack.error });
          return;
        }
        selfUserIdRef.current = ack.userId || null;
        for (const peerUserId of Array.from(peersRef.current.keys())) closePeer(peerUserId);
        setMessages([]);
        setState((prev) => ({
          status: 'connected',
          room: ack.room || room,
          role: ack.role || 'PARTICIPANT',
          avatarPosition: { x: 20, y: 20 },
          availability: prev.status === 'connected' ? prev.availability : 'ACTIVE',
          nearbyUsers: [],
        }));
      });
    },
    [token, closePeer],
  );

  const leaveRoom = useCallback(() => {
    socketRef.current?.emit('leave');
  }, []);

  const sendChat = useCallback((text: string) => {
    if (readOnly) return;
    socketRef.current?.emit('chat', { text });
  }, [readOnly]);

  const setAvailability = useCallback((availability: AvailabilityStatus) => {
    socketRef.current?.emit('set-status', { status: availability });
    setState((prev) => (prev.status === 'connected' ? { ...prev, availability } : prev));
  }, []);

  const sendWave = useCallback((targetUserId: string) => {
    if (readOnly) return;
    socketRef.current?.emit('wave', { target_user_id: targetUserId });
  }, [readOnly]);

  const sendModerationMute = useCallback((targetUserId: string) => {
    socketRef.current?.emit('moderation-mute', { target_user_id: targetUserId });
  }, []);

  const sendModerationKick = useCallback((targetUserId: string) => {
    socketRef.current?.emit('moderation-kick', { target_user_id: targetUserId });
  }, []);

  const sendTeamChat = useCallback(
    (input: { channelType: 'TEAM' | 'MENTOR_DM'; teamId?: string; peerUserId?: string; body: string }) => {
      socketRef.current?.emit('team_chat_send', {
        channel_type: input.channelType,
        team_id: input.teamId,
        peer_user_id: input.peerUserId,
        body: input.body,
      });
    },
    [],
  );

  const toggleMedia = useCallback(async () => {
    if (readOnly) return;
    if (mediaEnabled) {
      localStreamRef.current?.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
      setLocalStream(null);
      for (const peerUserId of Array.from(peersRef.current.keys())) closePeer(peerUserId);
      socketRef.current?.emit('media-toggle', { enabled: false });
      setMediaEnabled(false);
      return;
    }
    setMediaError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      setLocalStream(stream);
      socketRef.current?.emit('media-toggle', { enabled: true });
      setMediaEnabled(true);
    } catch (e) {
      setMediaError(e instanceof Error ? e.message : 'Camera/microphone access denied');
    }
  }, [mediaEnabled, closePeer, readOnly]);

  return {
    state,
    userId: selfUserIdRef.current,
    messages,
    teamChatMessages,
    interact,
    moveTo,
    changeRoom,
    leaveRoom,
    sendChat,
    sendTeamChat,
    sendModerationMute,
    sendModerationKick,
    moderationNotice,
    dismissModerationNotice: () => setModerationNotice(null),
    mediaEnabled,
    mediaError,
    localStream,
    remoteStreams,
    toggleMedia,
    setAvailability,
    sendWave,
    waves,
    dismissWave: (wave: WaveEvent) => setWaves((prev) => prev.filter((w) => w !== wave)),
  };
}
