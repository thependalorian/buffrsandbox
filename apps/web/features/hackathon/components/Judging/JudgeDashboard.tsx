'use client';

import type { Submission } from '../../utils/types';

export function JudgeDashboard({
  submissions,
  onScore,
}: {
  submissions: Submission[];
  onScore?: (submission: Submission) => void;
}) {
  return (
    <section className="hq-section">
      <h2>Judge Dashboard</h2>
      {!submissions.length && <p className="hq-text-muted">No submissions assigned yet.</p>}
      <div className="space-y-2">
        {submissions.map((s) => (
          <div key={s.id} className="hq-panel flex items-center justify-between p-3">
            <div>
              <p className="hq-text">{s.title}</p>
              <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>Status: {s.status}</p>
            </div>
            <button onClick={() => onScore?.(s)} className="hq-btn-accent">
              Score
            </button>
          </div>
        ))}
      </div>
    </section>
  );
}
