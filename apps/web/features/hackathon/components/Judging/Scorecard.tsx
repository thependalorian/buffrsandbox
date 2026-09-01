'use client';

import { useState, useEffect } from 'react';
import type { Submission } from '../../utils/types';
import { useApi } from '../../../../lib/api';

type Criterion = { id: string; name: string; weight_pct: number };

// Corrected 2026-09-01 (Schema Reconciliation, Phase 5 audit): this
// hardcoded a fixed 5-criterion list (innovation/technical/design/impact/
// presentation), completely ignoring the real per-event rubric
// (hackathon_judging_criteria, 0013) a host defines via the Host Wizard's
// Judging step — a host who configured their own criteria would have every
// judge scoring against labels that don't match what they set up at all.
// Now fetches the event's real criteria via
// GET events/:id/criteria on hackathon-judging-service.
export function Scorecard({
  submission,
  onSubmit,
}: {
  submission: Submission;
  onSubmit?: (scores: Record<string, number>, comments: Record<string, string>) => void;
}) {
  const { fetchApi } = useApi();
  const [criteria, setCriteria] = useState<Criterion[]>([]);
  const [loading, setLoading] = useState(true);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    fetchApi(`/hackathon-judging/events/${encodeURIComponent(submission.event_id)}/criteria`).then((res) => {
      if (cancelled) return;
      const data = res.data as { criteria?: Criterion[] } | null;
      const rows = data?.criteria || [];
      setCriteria(rows);
      setScores(Object.fromEntries(rows.map((c) => [c.id, 0])));
      setComments(Object.fromEntries(rows.map((c) => [c.id, ''])));
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [submission.event_id, fetchApi]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // Keyed by criterion name (not id) — matches the real
    // POST submissions/:id/scorecards contract, which stores `scores` as a
    // free-form JSONB keyed however the caller likes; name is what a judge
    // actually configured and what the feedback view should show back.
    const scoresByName = Object.fromEntries(criteria.map((c) => [c.name, scores[c.id] ?? 0]));
    const commentsByName = Object.fromEntries(criteria.map((c) => [c.name, comments[c.id] ?? '']));
    onSubmit?.(scoresByName, commentsByName);
  };

  if (loading) return <p className="hq-text-muted">Loading rubric…</p>;

  if (criteria.length === 0) {
    return <p className="hq-text-muted">This event's host hasn't set up judging criteria yet.</p>;
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-md)' }}>
        Score: {submission.title}
      </h3>
      {criteria.map((criterion) => (
        <div key={criterion.id} className="space-y-1">
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>
            {criterion.name} ({criterion.weight_pct}%)
          </label>
          <input
            type="number"
            min={0}
            max={10}
            step={0.5}
            className="hq-field"
            style={{ width: '6rem' }}
            value={scores[criterion.id] ?? 0}
            onChange={(e) => setScores((p) => ({ ...p, [criterion.id]: parseFloat(e.target.value) }))}
            required
          />
          <textarea
            className="hq-field"
            style={{ width: '100%', marginTop: '0.25rem' }}
            placeholder="Comment"
            value={comments[criterion.id] ?? ''}
            onChange={(e) => setComments((p) => ({ ...p, [criterion.id]: e.target.value }))}
            required
          />
        </div>
      ))}
      <button type="submit" className="hq-btn-accent">
        Submit score
      </button>
    </form>
  );
}
