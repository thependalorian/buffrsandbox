'use client';

import type { AvailabilityStatus } from '../../hooks/useVenue';

// eslint-disable-next-line @next/next/no-img-element -- static sprite from public/, no
// remote-image optimization pipeline needed for a small fixed-size 78x78 game sprite.

const STATUS_DOT_COLOR: Record<AvailabilityStatus, string> = {
  ACTIVE: 'var(--hq-signal-green)',
  BUSY: 'var(--hq-ember)',
  AWAY: 'var(--hq-ink-muted)',
};

/**
 * Real pixel-art character sprite (apps/web/public/hackathon-venue-sprites/avatar.png,
 * generated via scripts/assets/generate-hackathon-sprites.mjs / SpriteCook,
 * 2026-09-01) instead of a CSS-drawn dot. Still a single static pose — no walk-cycle
 * animation frames (see VenueRenderer's comment on why sprite-gen's animated-atlas
 * pipeline wasn't adopted for this pass).
 *
 * Status dot + click-to-wave (2026-09-01) — real availability
 * (useVenue's setAvailability/AvailabilityStatus) and a real "wave" nudge
 * (useVenue's sendWave), both backed by venue-websocket-service socket
 * events, not decorative. `onWave` is only passed for other avatars, never
 * your own.
 */
export function Avatar({
  position,
  label,
  availability,
  onWave,
  spriteUrl,
}: {
  position: { x: number; y: number };
  label?: string;
  availability?: AvailabilityStatus;
  onWave?: () => void;
  /** Real per-participant variant (2026-09-01) — see utils/avatarVariants.ts.
   *  Defaults to the shared avatar.png for anyone who hasn't picked one
   *  (or whose pick this client has no way to know — see VenueRenderer's
   *  comment on why only "you" can render a chosen variant). */
  spriteUrl?: string;
}) {
  return (
    <div
      className="absolute flex flex-col items-center"
      style={{
        left: position.x * 32,
        top: position.y * 32,
        transform: 'translate(-50%, -100%)',
        pointerEvents: onWave ? 'auto' : 'none',
        cursor: onWave ? 'pointer' : undefined,
      }}
      onClick={onWave}
      role={onWave ? 'button' : undefined}
      title={onWave ? `Wave at ${label}` : undefined}
    >
      {label && (
        <span className="hq-avatar-tag">
          {availability && <span aria-hidden="true" className="hq-avatar-tag-dot" style={{ background: STATUS_DOT_COLOR[availability] }} />}
          {label}
        </span>
      )}
      <img
        src={spriteUrl || '/hackathon-venue-sprites/avatar.png'}
        alt={label || 'Participant'}
        width={28}
        height={28}
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
