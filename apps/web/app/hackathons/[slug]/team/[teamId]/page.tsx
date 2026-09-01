'use client';

import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button } from '../../../../../components/ui';
import {
  useTeam,
  useSubmissions,
  useTeamGamification,
  TeamInfo,
  MemberList,
  JoinRequests,
  SubmissionPreview,
  CoverageGrid as CoverageGridComponent,
  Badge,
  RoomDecoratePanel,
  XpBar,
} from '@/features/hackathon';

// Replaces the old monolithic page.tsx's TeamDashboardView.
export default function TeamDashboardPage() {
  const { slug, teamId } = useParams<{ slug: string; teamId: string }>();
  const router = useRouter();
  const { team, loading } = useTeam(teamId);
  const { submissions } = useSubmissions(team?.event_id ?? null);
  const { coverage, earnedBadges, allBadges } = useTeamGamification(teamId);
  const submission = submissions.find((s) => s.team_id === teamId) || null;

  if (loading || !team) {
    return <p className="hq-text-muted">Loading team…</p>;
  }

  return (
    <>
      <PageHeader title="Team dashboard" actions={<Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}`)}>← Back to event</Button>} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-1 space-y-4">
          <TeamInfo team={team} />
          <MemberList team={team} />
          <JoinRequests team={team} />
          {/* Real fault-coverage-passed-count data (0063), not a fabricated
              XP number — see shared/XpBar.tsx's comment and Schema
              Reconciliation §7 in docs/hackathon-service-design.md. */}
          <XpBar passedCount={coverage.cells.filter((c) => c.passed).length} />
          <div className="flex flex-wrap gap-2">
            {allBadges.map((b) => (
              <Badge key={b} type={b} label={b.replace(/_/g, ' ')} earned={earnedBadges.includes(b)} />
            ))}
          </div>
          {/* Real per-team room (2026-09-01): every team gets its own
              private venue-websocket-service room keyed `team-room:{teamId}`
              (see teamRoomKeyFor in apps/venue-websocket-service/src/main.ts),
              rendered here from the same shared team-room-template.json every
              team's room actually uses — not a hash-picked stand-in from a
              fixed pool the way it worked before dynamic provisioning shipped. */}
          <RoomDecoratePanel roomId={`team-room:${teamId}`} />
        </div>
        <div className="md:col-span-2 space-y-6">
          {submission ? (
            <Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}/team/${teamId}/submission`)}>
              Edit submission
            </Button>
          ) : (
            <Button onClick={() => router.push(`/hackathons/${slug}/team/${teamId}/submission`)}>
              Start submission
            </Button>
          )}
          {submission ? <SubmissionPreview submission={submission} /> : <p className="hq-text-muted">No submission yet.</p>}
          <CoverageGridComponent data={coverage} />
        </div>
      </div>
    </>
  );
}
