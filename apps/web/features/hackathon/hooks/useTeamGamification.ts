'use client';

import { useState, useEffect } from 'react';
import type { CoverageGrid, CoverageGridCell } from '../utils/types';
import { useApi } from '../../../lib/api';

const ALL_BADGES = ['FAULT_COVERAGE_BRONZE', 'FAULT_COVERAGE_SILVER', 'FAULT_COVERAGE_GOLD'];

/** Real reader for the two gamification writers added 2026-09-01:
 *  bank-simulator-service's coverage-tracking (0063) and badge-award logic
 *  (docs/hackathon-service-design.md §7.1.1), surfaced via
 *  hackathon-team-service's GET /teams/:teamId/coverage and /badges. */
export function useTeamGamification(teamId: string | null) {
  const { fetchApi } = useApi();
  const [coverage, setCoverage] = useState<CoverageGrid>({ cells: [] });
  const [earnedBadges, setEarnedBadges] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetchApi(`/hackathon-teams/teams/${encodeURIComponent(teamId)}/coverage`),
      fetchApi(`/hackathon-teams/teams/${encodeURIComponent(teamId)}/badges`),
    ]).then(([covRes, badgeRes]) => {
      if (cancelled) return;
      const cov = covRes.data as { cells?: CoverageGridCell[] } | null;
      const badges = badgeRes.data as { badges?: Array<{ badge_type: string }> } | null;
      setCoverage({ cells: cov?.cells || [] });
      setEarnedBadges((badges?.badges || []).map((b) => b.badge_type));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [teamId, fetchApi]);

  return { coverage, earnedBadges, allBadges: ALL_BADGES, loading };
}
