'use client';

import { useMentors } from '../../hooks/useMentors';

// Real, scoped addition (2026-09-01 punch-list) — closes the gap where
// ChatOverlay's Mentor DM tab was permanently disabled because nothing
// threaded a mentorPeerUserId into VenueRoom.tsx. Backed by the real
// GET events/:id/mentors (0016) — no display name exists on that row, so
// this lists the real user_id and expertise tags rather than inventing a name.
export function MentorPicker({ eventId, value, onChange }: { eventId: string; value: string | null; onChange: (mentorUserId: string | null) => void }) {
  const { mentors, loading } = useMentors(eventId);

  if (loading) return null;
  if (mentors.length === 0) return null;

  return (
    <div className="hq-mentor-picker">
      <label className="hq-text-muted" htmlFor="hq-mentor-select" style={{ fontSize: 'var(--buffr-text-xs)' }}>
        DM a mentor
      </label>
      <select
        id="hq-mentor-select"
        className="hq-field"
        value={value || ''}
        onChange={(e) => onChange(e.target.value || null)}
      >
        <option value="">Select a mentor…</option>
        {mentors.map((m) => (
          <option key={m.id} value={m.user_id}>
            {m.user_id}{m.expertise_tags.length ? ` — ${m.expertise_tags.join(', ')}` : ''}
          </option>
        ))}
      </select>
    </div>
  );
}
