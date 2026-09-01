'use client';

import type { Submission } from '../../utils/types';

export function SubmissionPreview({ submission }: { submission: Submission }) {
  return (
    <section className="hq-panel space-y-2 p-4">
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Submission
      </h3>
      <p className="hq-text">Status: {submission.status}</p>
      <p className="hq-text">Title: {submission.title}</p>
      {submission.screening_results && (
        <div className="hq-text">
          Screening: {submission.screening_results.passed ? 'Passed' : 'Failed'}
        </div>
      )}
    </section>
  );
}
