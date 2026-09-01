'use client';

import { useState, useEffect } from 'react';
import { useApi } from '../../../../lib/api';

type TeamRow = { id: string; name: string; created_at: string };

// Corrected 2026-09-01: this previously called raw fetch() against
// /api/v1/hackathon/teams and a fabricated join-by-code endpoint that has no
// backend behind it (hackathon-team-service's real routes are
// events/:id/teams, teams/:teamId/join-requests, join-requests/:id/decide —
// see apps/hackathon-team-service/src/main.ts; there is no join-code path).
// Rewritten against those real endpoints via useApi, and dropped "join by
// code" since the real flow is create-a-team or request-to-join-an-existing-
// team, decided by that team's captain.
export function TeamSelection({ eventId, userId, onJoined }: { eventId: string; userId: string; onJoined: (teamId: string) => void }) {
  const { fetchApi } = useApi();
  const [mode, setMode] = useState<'browse' | 'create'>('browse');
  const [teams, setTeams] = useState<TeamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamName, setTeamName] = useState('');
  const [requestedTeamId, setRequestedTeamId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchApi(`/hackathon-teams/events/${encodeURIComponent(eventId)}/teams`).then((res) => {
      if (cancelled) return;
      const data = res.data as { teams?: TeamRow[] } | null;
      setTeams(data?.teams || []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  const createTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = await fetchApi(`/hackathon-teams/events/${encodeURIComponent(eventId)}/teams`, {
      method: 'POST',
      body: JSON.stringify({ name: teamName, member_user_ids: [userId] }),
    });
    const data = res.data as { error?: string; id?: string } | null;
    if (!res.ok || data?.error || !data?.id) {
      setError(data?.error || 'Failed to create team');
      return;
    }
    onJoined(data.id);
  };

  const requestToJoin = async (teamId: string) => {
    setError(null);
    const res = await fetchApi(`/hackathon-teams/teams/${teamId}/join-requests`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
    const data = res.data as { error?: string } | null;
    if (!res.ok || data?.error) {
      setError(data?.error || 'Failed to send join request');
      return;
    }
    setRequestedTeamId(teamId);
  };

  return (
    <div className="hq-section" style={{ borderTop: 'none', maxWidth: '36rem' }}>
      <h2>Find your team</h2>
      <div className="flex gap-2" style={{ marginBottom: 'var(--buffr-space-3)' }}>
        <button onClick={() => setMode('browse')} className={`hq-pill ${mode === 'browse' ? 'is-active' : ''}`}>
          Browse teams
        </button>
        <button onClick={() => setMode('create')} className={`hq-pill ${mode === 'create' ? 'is-active' : ''}`}>
          Create a team
        </button>
      </div>

      {mode === 'create' && (
        <form onSubmit={createTeam} className="space-y-3">
          <input
            className="hq-field"
            style={{ width: '100%' }}
            placeholder="Team name"
            value={teamName}
            onChange={(e) => setTeamName(e.target.value)}
            required
          />
          <button type="submit" className="hq-btn-accent">
            Create team
          </button>
        </form>
      )}

      {mode === 'browse' && (
        loading ? (
          <p className="hq-text-muted">Loading teams…</p>
        ) : teams.length === 0 ? (
          <p className="hq-text-muted">No teams yet. Be the first to create one.</p>
        ) : (
          <ul className="hq-list">
            {teams.map((team) => (
              <li key={team.id} className="hq-list-row">
                <span className="hq-text">{team.name}</span>
                {requestedTeamId === team.id ? (
                  <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>Request sent</span>
                ) : (
                  <button onClick={() => requestToJoin(team.id)} className="hq-btn-ghost-sm">
                    Request to join
                  </button>
                )}
              </li>
            ))}
          </ul>
        )
      )}
      {error && <p className="hq-error-text">{error}</p>}
    </div>
  );
}
