'use client';

import { useState, useEffect } from 'react';
import type { Event } from '../utils/types';
import { useApi } from '../../../lib/api';

export function useEvents() {
  const { fetchApi } = useApi();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi('/hackathon-events/events').then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load events');
      } else {
        const data = res.data as { events?: Event[] } | null;
        setEvents(data?.events || []);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchApi]);

  return { events, loading, error };
}
