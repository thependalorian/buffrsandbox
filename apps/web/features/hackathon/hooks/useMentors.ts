'use client';

import { useState, useEffect } from 'react';
import { useApi } from '../../../lib/api';

export type Mentor = { id: string; user_id: string; expertise_tags: string[]; created_at: string };

// Real endpoint (hackathon-team-service's GET events/:id/mentors, 0016) —
// only a user_id and expertise_tags exist, no display name field anywhere,
// so the picker built against this shows the real user_id, not an invented
// name.
export function useMentors(eventId: string | null) {
  const { fetchApi } = useApi();
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    fetchApi(`/hackathon-teams/events/${encodeURIComponent(eventId)}/mentors`).then((res) => {
      if (cancelled) return;
      const data = res.data as { mentors?: Mentor[] } | null;
      setMentors(data?.mentors || []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  return { mentors, loading };
}
