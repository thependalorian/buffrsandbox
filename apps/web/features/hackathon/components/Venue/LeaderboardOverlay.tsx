'use client';

import { LeaderboardTable } from '../shared/LeaderboardTable';
import type { LeaderboardEntry } from '../../utils/types';

export function LeaderboardOverlay({ entries }: { entries: LeaderboardEntry[] }) {
  return (
    <div className="hq-panel p-4">
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 'var(--buffr-space-2)' }}>
        Leaderboard
      </h3>
      <LeaderboardTable entries={entries} />
    </div>
  );
}
