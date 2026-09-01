'use client';

import { useState, useEffect } from 'react';
import type { LeaderboardEntry } from '../utils/types';
import { useApi } from '../../../lib/api';

type RawLeaderboardEntry = {
  submission_id: string;
  team_id: string;
  title: string;
  team_name: string | null;
  average_score: number | null;
  scorecard_count: number;
};

export function useJudging(eventId: string | null) {
  const { fetchApi } = useApi();
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi(`/hackathon-judging/events/${encodeURIComponent(eventId)}/leaderboard`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load leaderboard');
        setLoading(false);
        return;
      }
      const data = res.data as { leaderboard?: RawLeaderboardEntry[] } | null;
      // Backend already sorts by average_score desc — rank is the resulting index.
      // fault_coverage_count comes from gamification.coverage_grid (0056/0063) via
      // a second call below, keyed by team — real data, not a placeholder, but only
      // populated once a team's workspace has actually exercised fault scenarios.
      const entries = data?.leaderboard || [];
      Promise.all(
        entries.map((entry) =>
          fetchApi(`/hackathon-teams/teams/${encodeURIComponent(entry.team_id)}/coverage`).then((covRes) => {
            const cov = covRes.ok ? (covRes.data as { passed_count?: number } | null) : null;
            return {
              rank: 0,
              team_id: entry.team_id,
              team_name: entry.team_name || 'Unknown team',
              average_score: entry.average_score || 0,
              fault_coverage_count: cov?.passed_count || 0,
              submission_id: entry.submission_id,
              scores_by_judge: [],
            };
          }),
        ),
      ).then((mapped) => {
        if (cancelled) return;
        mapped.forEach((m, i) => {
          m.rank = i + 1;
        });
        setLeaderboard(mapped);
        setLoading(false);
      });
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  return { leaderboard, loading, error };
}
