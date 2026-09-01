'use client';

import { useCallback, useEffect, useState } from 'react';
import { useApi } from '../../../lib/api';

export interface OrganizerMetrics {
  teamCount: number;
  submissionsByStatus: Record<string, number>;
  scoredCount: number;
  totalLeaderboardEntries: number;
  roomOccupancy: Array<{ room: string; count: number }>;
}

const EMPTY: OrganizerMetrics = { teamCount: 0, submissionsByStatus: {}, scoredCount: 0, totalLeaderboardEntries: 0, roomOccupancy: [] };

/**
 * Real organizer metrics, composed client-side from real, already-existing
 * endpoints — there is no dedicated `/metrics` endpoint anywhere in the
 * backend (a prior design blueprint invented one).
 *
 * Room occupancy (2026-09-01, docs/hackathon-service-design.md Schema
 * Reconciliation §2) is now real too: venue-websocket-service's
 * `GET events/:id/occupancy` reads its own live in-memory roster directly.
 * That endpoint didn't exist until this pass — see that file's comment for
 * why a naive read of gamification.venue_engagement wouldn't have worked
 * (it's an append-only join/interact/chat log with no "still present"
 * signal) and why the in-memory roster needed a real cross-event isolation
 * fix first (rooms were previously keyed by plain room name, shared across
 * concurrent events).
 *
 * Still honestly missing: no participant headcount endpoint exists (team
 * membership is per-team via GET /teams/:id/members, no event-wide
 * aggregate), and no survey-response-count endpoint is listable per-event
 * (only per-survey-id). Those remain real gaps, not silently invented.
 */
export function useOrganizerMetrics(eventId: string | null) {
  const { fetchApi } = useApi();
  const [metrics, setMetrics] = useState<OrganizerMetrics>(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    const [teamsRes, submissionsRes, leaderboardRes, occupancyRes] = await Promise.all([
      fetchApi(`/hackathon-teams/events/${encodeURIComponent(eventId)}/teams`),
      fetchApi(`/hackathon-submissions/events/${encodeURIComponent(eventId)}/submissions`),
      fetchApi(`/hackathon-judging/events/${encodeURIComponent(eventId)}/leaderboard`),
      fetchApi(`/venue-websocket/events/${encodeURIComponent(eventId)}/occupancy`),
    ]);
    const teams = (teamsRes.data as { teams?: unknown[] } | null)?.teams || [];
    const submissions = (submissionsRes.data as { submissions?: Array<{ status?: string }> } | null)?.submissions || [];
    const leaderboard = (leaderboardRes.data as { leaderboard?: Array<{ scorecard_count?: number }> } | null)?.leaderboard || [];
    const roomOccupancy = (occupancyRes.data as { rooms?: Array<{ room: string; count: number }> } | null)?.rooms || [];

    const submissionsByStatus: Record<string, number> = {};
    for (const s of submissions) {
      const status = s.status || 'UNKNOWN';
      submissionsByStatus[status] = (submissionsByStatus[status] || 0) + 1;
    }

    setMetrics({
      teamCount: teams.length,
      submissionsByStatus,
      scoredCount: leaderboard.filter((e) => (e.scorecard_count || 0) > 0).length,
      totalLeaderboardEntries: leaderboard.length,
      roomOccupancy,
    });
    setLoading(false);
  }, [eventId, fetchApi]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { metrics, loading, refresh };
}
