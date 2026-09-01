'use client';

import { useState } from 'react';
import { AVATAR_VARIANTS, avatarSpriteUrl, getStoredAvatarVariant } from '../../utils/avatarVariants';

// Corrected 2026-09-01: this was previously label-only because only one flat-
// shaded avatar.png existed with nothing to pick between. Real, original
// recolors now exist (scripts/assets/generate-hackathon-sprites-inhouse.py's
// gen_avatar_variants — never traced or derived from any reference image),
// so this is a genuine visual picker. Still no backend field to persist a
// choice against (no per-user profile table — same gap as
// ParticipantForm.tsx), so the pick stays client-side only, same durability
// as the display name below always had.
export function AvatarCustomizer({ eventId, defaultLabel, onComplete }: { eventId: string; defaultLabel?: string; onComplete: (label: string, variant: string) => void }) {
  const [label, setLabel] = useState(defaultLabel || '');
  const [variant, setVariant] = useState(() => getStoredAvatarVariant(eventId) || AVATAR_VARIANTS[0].id);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = label.trim() || 'Participant';
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`hq-avatar-label:${eventId}`, trimmed);
      window.localStorage.setItem(`hq-avatar-variant:${eventId}`, variant);
    }
    onComplete(trimmed, variant);
  };

  return (
    <form onSubmit={save} className="hq-section" style={{ borderTop: 'none', maxWidth: '28rem' }}>
      <h2>Pick your avatar</h2>
      <div className="hq-avatar-picker-grid" style={{ marginBottom: 'var(--buffr-space-3)' }}>
        {AVATAR_VARIANTS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setVariant(v.id)}
            className={`hq-avatar-picker-swatch ${variant === v.id ? 'is-active' : ''}`}
            title={v.label}
            aria-pressed={variant === v.id}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static sprite */}
            <img src={avatarSpriteUrl(v.id)} alt={v.label} width={32} height={32} style={{ imageRendering: 'pixelated' }} />
          </button>
        ))}
      </div>
      <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Display name in venue</label>
      <input
        className="hq-field"
        style={{ width: '100%', marginTop: '0.25rem', marginBottom: 'var(--buffr-space-3)' }}
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="e.g. Alex"
        maxLength={40}
      />
      <button type="submit" className="hq-btn-accent">
        Enter venue
      </button>
    </form>
  );
}
