// Real avatar variants (2026-09-01), generated in-house and originally —
// see scripts/assets/generate-hackathon-sprites-inhouse.py's
// gen_avatar_variants(). Never a backend-synced choice (no per-user profile
// table exists — see ParticipantForm.tsx's comment for the same gap), so
// this is a client-side-only preference, same durability as the display
// name AvatarCustomizer already persisted before this.
export type AvatarVariant = { id: string; label: string };

export const AVATAR_VARIANTS: AvatarVariant[] = [
  { id: 'amber-1', label: 'Amber' },
  { id: 'amber-2', label: 'Amber (deep)' },
  { id: 'violet-1', label: 'Violet' },
  { id: 'violet-2', label: 'Violet (deep)' },
  { id: 'green-1', label: 'Green' },
  { id: 'green-2', label: 'Green (deep)' },
  { id: 'ember-1', label: 'Ember' },
  { id: 'ember-2', label: 'Ember (deep)' },
];

export function avatarSpriteUrl(variantId: string | null): string {
  const known = AVATAR_VARIANTS.some((v) => v.id === variantId);
  return known ? `/hackathon-venue-sprites/avatar-${variantId}.png` : '/hackathon-venue-sprites/avatar.png';
}

export function getStoredAvatarVariant(eventId: string): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(`hq-avatar-variant:${eventId}`);
}
