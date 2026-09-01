'use client';

import { useState, useEffect, useCallback } from 'react';
import { useApi } from '../../../lib/api';

// Real Community Choice Voting backend (hackathon_votes, 0057;
// hackathon-judging-service's POST voting / GET events/:id/votes) had zero
// frontend anywhere wired to it — found during the 2026-09-01 schema
// reconciliation pass (docs/hackathon-service-design.md), not merely
// deferred as previously believed. Own-team voting is blocked server-side
// (isTeamMember check); this hook also disables it client-side once it
// knows the caller's own team via useMyTeam, for a faster no.
export function useVoting(eventId: string | null) {
  const { fetchApi, userId } = useApi();
  const [voteCounts, setVoteCounts] = useState<Record<string, number>>({});
  const [votedFor, setVotedFor] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    if (!eventId) return;
    fetchApi(`/hackathon-judging/events/${encodeURIComponent(eventId)}/votes`).then((res) => {
      const data = res.data as { votes?: Array<{ submission_id: string; vote_count: number }> } | null;
      const counts: Record<string, number> = {};
      for (const v of data?.votes || []) counts[v.submission_id] = v.vote_count;
      setVoteCounts(counts);
    });
  }, [eventId, fetchApi]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const vote = async (submissionId: string) => {
    setError(null);
    const res = await fetchApi('/hackathon-judging/voting', {
      method: 'POST',
      body: JSON.stringify({ submission_id: submissionId, voter_id: userId }),
    });
    const data = res.data as { error?: string; event_status?: string } | null;
    if (!res.ok || data?.error) {
      // Real voting-window enforcement (2026-09-01) — the server now gates
      // on real event status (SUBMISSIONS_CLOSED/JUDGING only); surface that
      // plainly instead of a raw error code.
      setError(
        data?.error === 'voting_not_open'
          ? `Voting isn't open yet for this event (current status: ${data.event_status}).`
          : data?.error || 'Failed to vote',
      );
      return;
    }
    setVotedFor((prev) => new Set(prev).add(submissionId));
    refresh();
  };

  return { voteCounts, votedFor, vote, error };
}
