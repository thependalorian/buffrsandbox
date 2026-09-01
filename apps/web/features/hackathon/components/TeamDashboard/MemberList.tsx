'use client';

import { useState, useEffect } from 'react';
import type { Team } from '../../utils/types';
import { useApi } from '../../../../lib/api';

type MemberRow = { user_id: string; role: string; joined_at: string };

// Corrected 2026-09-01 (Schema Reconciliation, Phase 5 audit): this read
// `team.metadata?.members`, a field nothing ever writes — real membership
// lives in hackathon_team_members (0014), exposed via the real
// GET teams/:teamId/members on hackathon-team-service. The member list
// always rendered empty regardless of how many people had actually joined.
export function MemberList({ team }: { team: Team }) {
  const { fetchApi } = useApi();
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchApi(`/hackathon-teams/teams/${encodeURIComponent(team.id)}/members`).then((res) => {
      if (cancelled) return;
      const data = res.data as { members?: MemberRow[] } | null;
      setMembers(data?.members || []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [team.id, fetchApi]);

  return (
    <section className="hq-panel space-y-2 p-4">
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Members
      </h3>
      {loading ? (
        <p className="hq-text-muted">Loading…</p>
      ) : members.length === 0 ? (
        <p className="hq-text-muted">No members yet.</p>
      ) : (
        <ul className="hq-text space-y-1">
          {members.map((m) => (
            <li key={m.user_id}>{m.user_id} — {m.role || 'member'}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
