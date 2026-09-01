'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button, EmptyState } from '../../../../components/ui';
import { useEventBySlug, useSurvey } from '@/features/hackathon';

const RESPONDENT_ROLES = ['PARTICIPANT', 'MENTOR', 'JUDGE', 'OBSERVER'];

// Post-event survey (docs/hackathon-service-design.md §4.13), wired to
// 0016_hackathon_collaboration.sql's real survey tables via the new
// useSurvey hook (see that file's comment for the listing-endpoint gap this
// closed).
export default function SurveyPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { event } = useEventBySlug(slug);
  const { survey, loading, error, submitted, submitResponse } = useSurvey(event?.id ?? null);
  const [respondentRole, setRespondentRole] = useState('PARTICIPANT');
  const [answers, setAnswers] = useState<Record<string, string>>({});

  const back = <Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}`)}>← Back to event</Button>;

  if (loading || !event) {
    return <p className="hq-text-muted">Loading…</p>;
  }

  if (!survey) {
    return (
      <>
        <PageHeader title="Survey" actions={back} />
        <EmptyState title="No survey open right now" detail="This event's host hasn't opened a post-event survey yet." />
      </>
    );
  }

  if (submitted) {
    return (
      <>
        <PageHeader title={survey.title} actions={back} />
        <p className="hq-text">Thanks. Your response was recorded.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader title={survey.title} actions={back} />
      <form
        className="space-y-4 max-w-xl"
        onSubmit={(e) => {
          e.preventDefault();
          submitResponse(answers, respondentRole);
        }}
      >
        <div>
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>I am a</label>
          <div className="flex flex-wrap gap-2" style={{ marginTop: '0.25rem' }}>
            {RESPONDENT_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setRespondentRole(role)}
                className={`hq-pill ${respondentRole === role ? 'is-active' : ''}`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>
        {(survey.questions || []).map((q) => (
          <div key={q.id}>
            <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>{q.label}</label>
            <textarea
              className="hq-field"
              style={{ width: '100%', marginTop: '0.25rem' }}
              value={answers[q.id] || ''}
              onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
            />
          </div>
        ))}
        {error && <p className="hq-error-text">{error}</p>}
        <button type="submit" className="hq-btn-accent">Submit</button>
      </form>
    </>
  );
}
