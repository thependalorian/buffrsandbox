'use client';

import { useState, useEffect } from 'react';
import type { Prize, Sponsor, ScheduleItem } from '../utils/types';
import { useApi } from '../../../lib/api';

export interface PublicSubmission {
  id: string;
  team_id: string;
  title: string;
  description: string | null;
  status: string;
  submitted_at: string | null;
}

/**
 * Prizes/sponsors/schedule are real, separate hackathon-event-service tables
 * (GET /events/:id/prizes|sponsors|schedule) — NOT embedded fields on the event
 * object itself. An earlier version of this page read them off `event.metadata`,
 * which the backend never populates; that was silently rendering nothing.
 *
 * publicSubmissions is the real GET /events/:id/submissions/public on
 * hackathon-submission-service — every non-DRAFT submission's title+description,
 * visible to everyone, no opt-in (a deliberate, already-shipped policy; see
 * docs/hackathon-service-design.md "What is deliberately out of scope" — a
 * competing opt-in design was drafted and rejected 2026-09-01 in favor of this
 * one). Feeds the venue's Gallery Wall object, which previously had no backing
 * data source at all.
 */
export function useEventExtras(eventId: string | null) {
  const { fetchApi } = useApi();
  const [prizes, setPrizes] = useState<Prize[]>([]);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [publicSubmissions, setPublicSubmissions] = useState<PublicSubmission[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    Promise.all([
      fetchApi(`/hackathon-events/events/${encodeURIComponent(eventId)}/prizes`),
      fetchApi(`/hackathon-events/events/${encodeURIComponent(eventId)}/sponsors`),
      fetchApi(`/hackathon-events/events/${encodeURIComponent(eventId)}/schedule`),
      fetchApi(`/hackathon-submissions/events/${encodeURIComponent(eventId)}/submissions/public`),
    ]).then(([prizesRes, sponsorsRes, scheduleRes, publicSubmissionsRes]) => {
      if (cancelled) return;
      setPrizes(((prizesRes.data as { prizes?: Prize[] } | null)?.prizes) || []);
      setSponsors(((sponsorsRes.data as { sponsors?: Sponsor[] } | null)?.sponsors) || []);
      setSchedule(((scheduleRes.data as { schedule?: ScheduleItem[] } | null)?.schedule) || []);
      setPublicSubmissions(((publicSubmissionsRes.data as { submissions?: PublicSubmission[] } | null)?.submissions) || []);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  return { prizes, sponsors, schedule, publicSubmissions, loading };
}
