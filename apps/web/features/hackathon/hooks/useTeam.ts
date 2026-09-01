'use client';

import { useState, useEffect } from 'react';
import type { Team } from '../utils/types';
import { useApi } from '../../../lib/api';

export function useTeam(teamId: string | null) {
  const { fetchApi } = useApi();
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi(`/hackathon-teams/teams/${encodeURIComponent(teamId)}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load team');
      } else {
        setTeam(res.data as Team);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [teamId, fetchApi]);

  return { team, loading, error };
}
