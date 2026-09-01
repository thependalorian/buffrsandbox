'use client';

import { useState, useEffect } from 'react';
import type { Submission } from '../utils/types';
import { useApi } from '../../../lib/api';

export function useSubmissions(eventId: string | null) {
  const { fetchApi } = useApi();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi(`/hackathon-submissions/events/${encodeURIComponent(eventId)}/submissions`).then((res) => {
      if (cancelled) return;
      if (!res.ok) {
        setError(res.error || 'Failed to load submissions');
      } else {
        const data = res.data as { submissions?: Submission[] } | null;
        setSubmissions(data?.submissions || []);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi]);

  return { submissions, loading, error };
}
