'use client';

import type { WaveEvent } from '../../hooks/useVenue';

// Real "wave" nudge notification (2026-09-01) — matches the reference's
// "X waved at you" toast pattern. Backed by a real ephemeral socket event
// (venue-websocket-service's 'wave'/'waved-at'), not decorative.
export function WaveToast({ waves, onDismiss }: { waves: WaveEvent[]; onDismiss: (wave: WaveEvent) => void }) {
  if (waves.length === 0) return null;
  return (
    <div className="hq-wave-toast-stack">
      {waves.map((w) => (
        <div key={w.timestamp} className="hq-panel hq-wave-toast">
          <span className="hq-text">{w.fromUserId} waved at you</span>
          <button onClick={() => onDismiss(w)} className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
            Dismiss
          </button>
        </div>
      ))}
    </div>
  );
}
