'use client';

import type { AvailabilityStatus } from '../../hooks/useVenue';

const OPTIONS: AvailabilityStatus[] = ['ACTIVE', 'BUSY', 'AWAY'];
const LABELS: Record<AvailabilityStatus, string> = { ACTIVE: 'Active', BUSY: 'Busy', AWAY: 'Away' };
const COLORS: Record<AvailabilityStatus, string> = {
  ACTIVE: 'var(--hq-signal-green)',
  BUSY: 'var(--hq-ember)',
  AWAY: 'var(--hq-ink-muted)',
};

// Real availability (2026-09-01) — venue-websocket-service's set-status
// socket event, broadcast to everyone in the room via position_update, not
// a client-only label. See useVenue.ts's setAvailability comment.
export function AvailabilityToggle({ value, onChange }: { value: AvailabilityStatus; onChange: (status: AvailabilityStatus) => void }) {
  return (
    <div className="hq-availability-toggle" role="radiogroup" aria-label="Your availability">
      {OPTIONS.map((opt) => (
        <button
          key={opt}
          role="radio"
          aria-checked={value === opt}
          onClick={() => onChange(opt)}
          className={`hq-pill ${value === opt ? 'is-active' : ''}`}
          style={value === opt ? { borderColor: COLORS[opt], color: COLORS[opt] } : undefined}
        >
          <span aria-hidden="true" className="hq-avatar-tag-dot" style={{ background: COLORS[opt], marginRight: '0.3rem' }} />
          {LABELS[opt]}
        </button>
      ))}
    </div>
  );
}
