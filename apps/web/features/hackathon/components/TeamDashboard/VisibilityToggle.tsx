'use client';

// Corrected before shipping: an opt-in per-team visibility toggle (migration
// 0067) was a real alternative considered on 2026-09-01 and explicitly
// rejected in favor of the already-shipped policy — see
// docs/hackathon-service-design.md's "What is deliberately out of scope for
// the kernel" section. hackathon-submission-service's real
// GET /events/:id/submissions/public shows every non-DRAFT submission's
// title+description to everyone, with no per-team override and no
// `visibility` column anywhere in the schema. So this is not a functional
// toggle (there is nothing server-side for it to control) — it states the
// real policy plainly instead of fabricating a switch that does nothing.
export function VisibilityToggle({ status }: { status: string }) {
  const isDraft = status === 'DRAFT';
  return (
    <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
      {isDraft
        ? 'While this submission is a draft, it is not visible to anyone else.'
        : 'Once submitted, your title and one-liner description are visible to every participant in the gallery. This applies to every team equally, with no per-team opt-out.'}
    </p>
  );
}
