'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button, ErrorBanner } from '../../../../components/ui';
import { useApi } from '../../../../lib/api';
import {
  useEventBySlug,
  useSubmissions,
  JudgeDashboard,
  Scorecard,
  ConflictOfInterestGuard,
  SubmissionComments,
} from '@/features/hackathon';

// Replaces the old monolithic page.tsx's JudgeView, verbatim logic.
export default function JudgePage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { fetchApi, userId } = useApi();
  const { submissions, error: submissionsError } = useSubmissions(event?.id ?? null);
  const [scoringSubmissionId, setScoringSubmissionId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const scoringSubmission = submissions.find((s) => s.id === scoringSubmissionId) || null;

  const submitScore = async (scores: Record<string, number>, comments: Record<string, string>) => {
    if (!scoringSubmissionId) return;
    const total = Object.values(scores).reduce((a, b) => a + b, 0);
    const res = await fetchApi(`/hackathon-judging/submissions/${scoringSubmissionId}/scorecards`, {
      method: 'POST',
      body: JSON.stringify({ judge_user_id: userId, scores, total, notes: JSON.stringify(comments) }),
    });
    const data = res.data as { error?: string } | null;
    if (!res.ok || data?.error) {
      setSubmitError(data?.error || 'Failed to submit score');
      return;
    }
    setSubmitError(null);
    setScoringSubmissionId(null);
  };

  return (
    <>
      <PageHeader title="Judge portal" actions={<Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}`)}>← Back to event</Button>} />
      {submissionsError && <ErrorBanner message={submissionsError} />}
      {scoringSubmission ? (
        <div className="max-w-xl">
          <Button variant="ghost" onClick={() => setScoringSubmissionId(null)}>← Back to submissions</Button>
          {submitError && <ErrorBanner message={submitError} />}
          <ConflictOfInterestGuard submissionId={scoringSubmission.id}>
            <Scorecard submission={scoringSubmission} onSubmit={submitScore} />
          </ConflictOfInterestGuard>
          <div style={{ marginTop: 'var(--buffr-space-4)' }}>
            <SubmissionComments submissionId={scoringSubmission.id} />
          </div>
        </div>
      ) : (
        <JudgeDashboard submissions={submissions} onScore={(s) => setScoringSubmissionId(s.id)} />
      )}
    </>
  );
}
