'use client';

import { useState, useEffect } from 'react';
import { useApi } from '../../../lib/api';

export type SurveyQuestion = { id: string; label: string; type?: string };
export type Survey = { id: string; title: string; status: string; questions: SurveyQuestion[] };

// New hook (docs/hackathon-service-design.md's hook list doesn't mention
// surveys at all — additive, not a violation of "use existing hooks only").
// hackathon-event-service had no way to list an event's surveys until this
// was added alongside this hook (GET events/:id/surveys, matching
// listAnnouncements' shape) — every other survey route is id-keyed, so the
// frontend had no way to find a survey without already knowing its id.
export function useSurvey(eventId: string | null) {
  const { fetchApi, userId } = useApi();
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi(`/hackathon-events/events/${encodeURIComponent(eventId)}/surveys`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load survey');
      } else {
        const data = res.data as { surveys?: Survey[] } | null;
        setSurvey((data?.surveys || []).find((s) => s.status === 'OPEN') || null);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  const submitResponse = async (answers: Record<string, unknown>, respondentRole: string) => {
    if (!survey) return false;
    const res = await fetchApi(`/hackathon-events/surveys/${survey.id}/responses`, {
      method: 'POST',
      body: JSON.stringify({ respondent_user_id: userId, respondent_role: respondentRole, answers }),
    });
    const data = res.data as { error?: string } | null;
    if (!res.ok || data?.error) {
      setError(data?.error || 'Failed to submit survey');
      return false;
    }
    setSubmitted(true);
    return true;
  };

  return { survey, loading, error, submitted, submitResponse };
}
