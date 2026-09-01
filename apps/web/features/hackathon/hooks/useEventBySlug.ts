'use client';

// The backend's GET /hackathon-events/events/:id (see useEvent.ts) is keyed by
// id, not slug, and there is no GET .../events/by-slug/:slug endpoint. Every
// `[slug]` route needs an event's id to call the id-keyed hooks
// (useEvent, useTeam, useJudging, useVenue, ...), so this resolves
// slug -> id by scanning the already-fetched events list once, then delegates
// to useEvent for the real fetch. Costs one extra events-list fetch per event
// page load — acceptable at hackathon-scale event/team volumes.

import { useEvents } from './useEvents';
import { useEvent } from './useEvent';

export function useEventBySlug(slug: string | null) {
  const { events, loading: eventsLoading, error: eventsError } = useEvents();
  const matched = slug ? events.find((e) => e.slug === slug) : undefined;
  const { event, loading: eventLoading, error: eventError } = useEvent(matched?.id ?? null);

  return {
    event,
    loading: eventsLoading || (Boolean(matched) && eventLoading),
    error: eventsError || eventError,
    notFound: !eventsLoading && slug != null && !matched,
  };
}
