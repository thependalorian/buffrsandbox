'use client';

import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button, ErrorBanner } from '../../../../components/ui';
import { useEventBySlug, useJudging, LeaderboardTable } from '@/features/hackathon';

// Public leaderboard (docs/hackathon-service-design.md §4.10) — standalone
// full-width page wrapping the same real LeaderboardTable/useJudging data
// already used inside the venue's LeaderboardOverlay, so a rank someone sees
// here matches the venue exactly (one real source, no separate cache).
export default function LeaderboardPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { leaderboard, loading, error } = useJudging(event?.id ?? null);

  return (
    <>
      <PageHeader
        title={event ? `${event.title}: Leaderboard` : 'Leaderboard'}
        actions={<Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}`)}>← Back to event</Button>}
      />
      {error && <ErrorBanner message={error} />}
      {loading ? (
        <p className="hq-text-muted">Loading rankings…</p>
      ) : (
        <div className="hq-panel" style={{ padding: 'var(--buffr-space-4)' }}>
          <LeaderboardTable entries={leaderboard} />
        </div>
      )}
    </>
  );
}
