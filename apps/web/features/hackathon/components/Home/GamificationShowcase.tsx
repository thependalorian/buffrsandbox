'use client';

import { copy } from '../../../../lib/copy';
import { Badge } from '../shared/Badge';
import { LeaderboardTable } from '../shared/LeaderboardTable';
import type { LeaderboardEntry } from '../../utils/types';

// The events index has no single team/event in scope, so there is no real
// useTeamGamification data to show here — per docs/hackathon-service-design.md
// §4.1, this showcase falls back to explicitly-labeled example data rather
// than a fabricated "real" number. Once a viewer opens a specific event, the
// real leaderboard/coverage grid render from real data (Team Dashboard,
// Venue leaderboard overlay, /leaderboard route).
const EXAMPLE_ENTRIES: LeaderboardEntry[] = [
  { rank: 1, team_id: 'example-1', team_name: 'Sesame Street Fintechs', average_score: 9.2, fault_coverage_count: 24, submission_id: 'example-sub-1', scores_by_judge: [] },
  { rank: 2, team_id: 'example-2', team_name: 'Namib Ledger Collective', average_score: 8.7, fault_coverage_count: 19, submission_id: 'example-sub-2', scores_by_judge: [] },
  { rank: 3, team_id: 'example-3', team_name: 'Okavango Open Banking', average_score: 8.1, fault_coverage_count: 15, submission_id: 'example-sub-3', scores_by_judge: [] },
];
const EXAMPLE_BADGES = ['FAULT_COVERAGE_BRONZE', 'FAULT_COVERAGE_SILVER', 'FAULT_COVERAGE_GOLD'];

export function GamificationShowcase() {
  const t = copy.hackathon.home;
  return (
    <section className="hq-section">
      <h2>{t.gamificationTitle}</h2>
      <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', marginBottom: 'var(--buffr-space-3)' }}>
        Example data. Real rankings and badges appear once an event starts judging.
      </p>
      <div className="hq-panel" style={{ padding: 'var(--buffr-space-4)' }}>
        <LeaderboardTable entries={EXAMPLE_ENTRIES} />
        <div className="flex flex-wrap gap-2" style={{ marginTop: 'var(--buffr-space-3)' }}>
          {EXAMPLE_BADGES.map((b) => (
            <Badge key={b} type={b} label={b.replace(/_/g, ' ')} earned />
          ))}
        </div>
      </div>
    </section>
  );
}
