'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * "X started talking nearby" announcement (2026-09-01) — a real UX gap this
 * closes: peers previously connected silently, with no moment marking it.
 * Pattern lifted from Gather.town's own proximity notification (an avatar-
 * initial chip + status line, auto-dismissing), recolored into this app's
 * real --hq-* void/ink/amber tokens rather than Gather's palette — the shape
 * of the interaction transfers, the brand doesn't.
 */
function ProximityAnnouncement({ userIds }: { userIds: string[] }) {
  if (userIds.length === 0) return null;
  return (
    <div
      className="hq-panel"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.6rem',
        padding: '0.5rem 0.75rem',
        marginBottom: 'var(--buffr-space-2)',
        borderColor: 'var(--hq-amber)',
      }}
    >
      <div style={{ display: 'flex' }}>
        {userIds.slice(0, 3).map((id, i) => (
          <span
            key={id}
            className="hq-text"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '1.75rem',
              height: '1.75rem',
              borderRadius: '9999px',
              background: 'var(--hq-void-raised)',
              border: '1px solid var(--hq-amber)',
              fontSize: 'var(--buffr-text-xs)',
              marginLeft: i === 0 ? 0 : '-0.5rem',
            }}
          >
            {id.charAt(0).toUpperCase()}
          </span>
        ))}
      </div>
      <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
        {userIds.length === 1 ? `${userIds[0]} joined` : `${userIds.join(', ')} joined`} the call nearby
      </span>
    </div>
  );
}

function VideoTile({ stream, label, muted }: { stream: MediaStream; label: string; muted: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return (
    <div className="hq-panel relative overflow-hidden">
      <video ref={ref} autoPlay playsInline muted={muted} className="h-24 w-32 object-cover" />
      <span className="hq-avatar-tag" style={{ position: 'absolute', bottom: '0.25rem', left: '0.25rem', margin: 0 }}>{label}</span>
    </div>
  );
}

/**
 * Proximity video/voice UI — off by default (matches Gather.town's own
 * "muted by default" convention, and avoids requesting camera/mic access
 * without explicit consent). Remote tiles appear only for peers the venue
 * WebRTC mesh has actually connected to (see useVenue's webrtc-peer-join
 * handling) — proximity, not a standing group call.
 */
export function MediaPanel({
  mediaEnabled,
  mediaError,
  localStream,
  remoteStreams,
  onToggle,
}: {
  mediaEnabled: boolean;
  mediaError: string | null;
  localStream: MediaStream | null;
  remoteStreams: Record<string, MediaStream>;
  onToggle: () => void;
}) {
  const remoteEntries = Object.entries(remoteStreams);
  const [justJoined, setJustJoined] = useState<string[]>([]);
  const knownPeersRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const currentIds = Object.keys(remoteStreams);
    const newlyArrived = currentIds.filter((id) => !knownPeersRef.current.has(id));
    knownPeersRef.current = new Set(currentIds);
    if (newlyArrived.length === 0) return;
    setJustJoined((prev) => [...prev, ...newlyArrived]);
    const timer = setTimeout(() => {
      setJustJoined((prev) => prev.filter((id) => !newlyArrived.includes(id)));
    }, 4000);
    return () => clearTimeout(timer);
  }, [remoteStreams]);

  return (
    <div className="hq-panel p-3">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)' }}>
          Proximity video/voice
        </h3>
        <button onClick={onToggle} className={mediaEnabled ? 'hq-btn-danger' : 'hq-btn-accent'}>
          {mediaEnabled ? 'Turn off camera/mic' : 'Turn on camera/mic'}
        </button>
      </div>
      {mediaError && <p className="hq-error-text" style={{ marginBottom: 'var(--buffr-space-2)' }}>{mediaError}</p>}
      <ProximityAnnouncement userIds={justJoined} />
      {!mediaEnabled && (
        <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
          Off by default. Turning it on connects you directly (peer-to-peer, no server relay) to anyone whose avatar
          walks near yours — same as Gather.town's proximity model, and disconnects automatically when they walk away.
        </p>
      )}
      {mediaEnabled && (
        <div className="flex flex-wrap gap-2">
          {localStream && <VideoTile stream={localStream} label="you" muted />}
          {remoteEntries.map(([userId, stream]) => (
            <VideoTile key={userId} stream={stream} label={userId} muted={false} />
          ))}
          {remoteEntries.length === 0 && (
            <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>No one nearby with video/voice on yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
