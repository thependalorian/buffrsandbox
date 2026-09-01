'use client';

import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button, EmptyState } from '../../../../components/ui';
import { useEventBySlug, useEventExtras, useVoting, useMyTeam } from '@/features/hackathon';

// Public gallery (docs/hackathon-service-design.md §4.11). Real endpoint
// (hackathon-submission-service's GET .../submissions/public) returns only
// id/team_id/title/description/status/submitted_at — no screenshots field
// exists on that response today (confirmed by reading the actual query in
// apps/hackathon-submission-service/src/main.ts), so cards are text-only
// rather than inventing an image URL the backend never sends.
//
// Community Choice Voting (2026-09-01, Schema Reconciliation §5) — a
// complete, real backend (hackathon_votes, 0057) existed with zero frontend
// anywhere wired to it. Note: the design doc's §4.5 describes a
// host-configured voting window (opens after the submission deadline,
// closes before awards) that the real castVote endpoint does not enforce —
// this UI doesn't fabricate that window either, it just exposes the real,
// always-open vote.
export default function GalleryPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { publicSubmissions, loading } = useEventExtras(event?.id ?? null);
  const { voteCounts, votedFor, vote, error } = useVoting(event?.id ?? null);
  const { teamId: myTeamId } = useMyTeam(event?.id ?? null);

  return (
    <>
      <PageHeader
        title="Gallery"
        description="Every submitted project's title and one-liner, visible to everyone as soon as a team submits."
        actions={<Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}`)}>← Back to event</Button>}
      />
      {error && <p className="hq-error-text">{error}</p>}
      {loading ? (
        <p className="hq-text-muted">Loading submissions…</p>
      ) : publicSubmissions.length === 0 ? (
        <EmptyState title="No submissions yet" detail="Once a team submits, it shows up here." />
      ) : (
        <div className="home-grid">
          {publicSubmissions.map((s) => {
            const isOwnTeam = myTeamId != null && s.team_id === myTeamId;
            const hasVoted = votedFor.has(s.id);
            return (
              <div key={s.id} className="home-tile">
                <strong>{s.title}</strong>
                {s.description && (
                  <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', margin: '0.35rem 0 0' }}>
                    {s.description}
                  </p>
                )}
                <div className="flex items-center gap-2" style={{ marginTop: 'var(--buffr-space-2)' }}>
                  <button
                    onClick={() => vote(s.id)}
                    disabled={isOwnTeam || hasVoted}
                    className="hq-btn-ghost-sm"
                    title={isOwnTeam ? "You can't vote for your own team" : hasVoted ? 'Already voted' : 'Vote for this project'}
                  >
                    {hasVoted ? 'Voted' : 'Vote'}
                  </button>
                  <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
                    {voteCounts[s.id] || 0} vote{(voteCounts[s.id] || 0) === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
