'use client';

import { useState, useEffect } from 'react';
import type { Event } from '../utils/types';
import { useApi } from '../../../lib/api';

export function useEvent(eventId: string | null) {
  const { fetchApi } = useApi();
  const [event, setEvent] = useState<Event | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi(`/hackathon-events/events/${encodeURIComponent(eventId)}`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load event');
      } else {
        setEvent(res.data as Event);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  return { event, loading, error };
}
