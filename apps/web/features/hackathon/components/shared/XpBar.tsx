'use client';

// No XP/points field exists anywhere in useTeamGamification or its backend
// (hackathon-team-service exposes GET .../coverage and .../badges only — no
// /xp or points column on any gamification table). Rather than fabricate a
// number, this renders the fault-coverage count it actually has real data
// for, clearly labeled, with progress toward the same 25-scenario full-
// coverage threshold the badge-award logic uses (docs/hackathon-service-design.md
// §7.1.1) — real data, not an invented "XP" score.
const FULL_COVERAGE_COUNT = 25;

export function XpBar({ passedCount }: { passedCount: number }) {
  const pct = Math.min(100, Math.round((passedCount / FULL_COVERAGE_COUNT) * 100));
  return (
    <div className="hq-xp-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="hq-xp-bar-track">
        <div className="hq-xp-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
        Fault coverage: {passedCount}/{FULL_COVERAGE_COUNT}
      </span>
    </div>
  );
}
