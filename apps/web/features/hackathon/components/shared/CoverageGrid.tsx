'use client';

import type { CoverageGrid as CoverageGridType } from '../../utils/types';

// Real institution codes seeded by synthetic-data-service (apps/synthetic-data-service/src/seed.ts)
// — a previous version of this component used display names ('BankWindhoek',
// 'StandardBank', 'Nedbank', 'NamPost') instead of the actual seeded codes ('BW',
// 'SB', 'NED', 'NAMPOST'), so only the FNB row could ever match real coverage data.
const INSTITUTIONS = [
  { code: 'FNB', label: 'FNB' },
  { code: 'SB', label: 'Standard Bank' },
  { code: 'BW', label: 'Bank Windhoek' },
  { code: 'NED', label: 'Nedbank' },
  { code: 'NAMPOST', label: 'NamPost' },
] as const;
// fault_scenario_code (packages/db/src/migrations/0058) is uppercase — the API
// already returns behavior in that case; matching lowercase here silently failed
// every comparison.
const BEHAVIORS = ['TIMEOUT', 'MAINTENANCE', 'CONSENT_EXPIRED', 'RATE_LIMIT', 'FRAUD_ALERT'] as const;

type Status = 'not_attempted' | 'attempted' | 'passed';

export function CoverageGrid({
  data,
  onCellClick,
}: {
  data: CoverageGridType;
  onCellClick?: (institution: string, behavior: string) => void;
}) {
  const getStatus = (institution: string, behavior: string): Status => {
    const cell = data.cells.find(
      (c) => c.institution.toUpperCase() === institution.toUpperCase() && c.behavior.toUpperCase() === behavior,
    );
    if (!cell) return 'not_attempted';
    if (cell.passed) return 'passed';
    if (cell.attempted) return 'attempted';
    return 'not_attempted';
  };

  const passedCount = data.cells.filter((c) => c.passed).length;
  const total = INSTITUTIONS.length * BEHAVIORS.length;
  const behaviorLabel = (b: string) => b.replace(/_/g, ' ').toLowerCase();
  const percentage = Math.round((passedCount / total) * 100);

  return (
    <div className="space-y-2">
      <div className="hq-text flex items-center justify-between" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        <span>Coverage</span>
        <span>
          {passedCount}/{total} ({percentage}%)
        </span>
      </div>
      <div style={{ width: '100%', background: 'var(--hq-void-raised)', borderRadius: 'var(--buffr-radius-pill)', height: '0.5rem' }}>
        <div style={{ background: 'var(--hq-signal-green)', height: '0.5rem', borderRadius: 'var(--buffr-radius-pill)', width: `${percentage}%`, transition: 'width 0.2s var(--buffr-ease)' }} />
      </div>
      <div className="overflow-x-auto">
        <table className="hq-text w-full border-collapse" style={{ fontSize: 'var(--buffr-text-sm)' }}>
          <thead>
            <tr>
              <th className="text-left p-2" style={{ border: '1px solid var(--hq-border)' }}>Institution</th>
              {BEHAVIORS.map((b) => (
                <th key={b} className="p-2 uppercase" style={{ border: '1px solid var(--hq-border)', fontSize: 'var(--buffr-text-xs)' }}>
                  {behaviorLabel(b)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {INSTITUTIONS.map((inst) => (
              <tr key={inst.code}>
                <td className="p-2 font-mono" style={{ border: '1px solid var(--hq-border)', fontSize: 'var(--buffr-text-xs)' }}>{inst.label}</td>
                {BEHAVIORS.map((behavior) => {
                  const status = getStatus(inst.code, behavior);
                  return (
                    <td
                      key={behavior}
                      className="p-2 text-center cursor-pointer"
                      style={{ border: '1px solid var(--hq-border)' }}
                      onClick={() => onCellClick?.(inst.code, behavior)}
                    >
                      {status === 'passed' && (
                        <span style={{ color: 'var(--hq-signal-green)' }} title="Passed" aria-label="Passed">
                          &#9679;
                        </span>
                      )}
                      {status === 'attempted' && (
                        <span style={{ color: 'var(--hq-amber)' }} title="Attempted, not yet passed" aria-label="Attempted">
                          &#9650;
                        </span>
                      )}
                      {status === 'not_attempted' && (
                        <span className="hq-text-muted" title="Not attempted" aria-label="Not attempted">
                          &#9675;
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
