'use client';

import { useState, useEffect, useCallback } from 'react';
import type { Team } from '../../utils/types';
import { useApi } from '../../../../lib/api';

type JoinRequestRow = { id: string; user_id: string; status: string; message: string | null; created_at: string };

// Corrected 2026-09-01 (Schema Reconciliation, Phase 5 audit): this read
// `team.metadata?.join_requests`, a field nothing ever writes — real join
// requests live in their own table (hackathon_team_join_requests, 0016),
// with real endpoints (GET teams/:teamId/join-requests, POST
// join-requests/:id/decide on hackathon-team-service). The "No pending join
// requests" empty state always showed, even with real pending requests, and
// a captain had no way to approve or decline anyone through this UI at all.
export function JoinRequests({ team }: { team: Team }) {
  const { fetchApi, userId } = useApi();
  const [requests, setRequests] = useState<JoinRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [decidingId, setDecidingId] = useState<string | null>(null);

  const refresh = useCallback(() => {
    fetchApi(`/hackathon-teams/teams/${encodeURIComponent(team.id)}/join-requests?status=PENDING`).then((res) => {
      const data = res.data as { join_requests?: JoinRequestRow[] } | null;
      setRequests(data?.join_requests || []);
      setLoading(false);
    });
  }, [team.id, fetchApi]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const decide = async (id: string, decision: 'ACCEPTED' | 'DECLINED') => {
    setDecidingId(id);
    await fetchApi(`/hackathon-teams/join-requests/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision, decided_by_user_id: userId }),
    });
    setDecidingId(null);
    refresh();
  };

  return (
    <section className="hq-panel space-y-2 p-4">
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Join requests
      </h3>
      {loading ? (
        <p className="hq-text-muted">Loading…</p>
      ) : requests.length === 0 ? (
        <p className="hq-text-muted">No pending join requests.</p>
      ) : (
        <ul className="hq-list">
          {requests.map((r) => (
            <li key={r.id} className="hq-list-row">
              <span className="hq-text">{r.user_id}{r.message ? ` — ${r.message}` : ''}</span>
              <div className="flex gap-2">
                <button onClick={() => decide(r.id, 'ACCEPTED')} disabled={decidingId === r.id} className="hq-btn-ghost-sm">
                  Accept
                </button>
                <button onClick={() => decide(r.id, 'DECLINED')} disabled={decidingId === r.id} className="hq-btn-ghost-sm">
                  Decline
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
