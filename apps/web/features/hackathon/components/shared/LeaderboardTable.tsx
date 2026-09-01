'use client';

import type { LeaderboardEntry } from '../../utils/types';

export function LeaderboardTable({ entries }: { entries: LeaderboardEntry[] }) {
  if (!entries.length) {
    return <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No rankings yet.</p>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        <thead>
          <tr className="hq-text-muted text-left" style={{ borderBottom: '1px solid var(--hq-border)' }}>
            <th className="pb-2 pr-4">Rank</th>
            <th className="pb-2 pr-4">Team</th>
            <th className="pb-2 pr-4">Score</th>
            <th className="pb-2">Fault Coverage</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.team_id} className="hq-text" style={{ borderBottom: '1px solid var(--hq-border)' }}>
              <td className="py-2 pr-4 font-mono">#{entry.rank}</td>
              <td className="py-2 pr-4">{entry.team_name}</td>
              <td className="py-2 pr-4">{entry.average_score.toFixed(1)}</td>
              <td className="py-2">{entry.fault_coverage_count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
