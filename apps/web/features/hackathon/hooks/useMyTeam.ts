'use client';

import { useState, useEffect } from 'react';
import { useApi } from '../../../lib/api';

// Real addition (2026-09-01, Schema Reconciliation §4) — resolves the
// connected user's own team for this event via hackathon-team-service's new
// GET events/:id/my-team, closing the gap where ChatOverlay's Team tab was
// permanently disabled because nothing ever told VenueRoom which team the
// participant was on.
export function useMyTeam(eventId: string | null) {
  const { fetchApi, userId } = useApi();
  const [teamId, setTeamId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!eventId || !userId) return;
    let cancelled = false;
    setLoading(true);
    fetchApi(`/hackathon-teams/events/${encodeURIComponent(eventId)}/my-team?user_id=${encodeURIComponent(userId)}`).then((res) => {
      if (cancelled) return;
      const data = res.data as { team?: { id: string; name: string } | null } | null;
      setTeamId(data?.team?.id ?? null);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, userId, fetchApi]);

  return { teamId, loading };
}
