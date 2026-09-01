'use client';

import { useState, useEffect } from 'react';
import { useApi } from '../../../lib/api';

// Real venue-token issuance (hackathon-event-service POST
// /events/:id/venue-tokens). Corrected 2026-09-01: this used to send a
// client-computed `role` (derived from the Sandbox's demo-persona switcher —
// a completely different role system from Buffr HQ's real
// participant/captain/judge/mentor/organizer/observer roles) that the server
// trusted verbatim — any request could claim ORGANIZER or JUDGE regardless of
// whether the caller actually held that duty for this event. The server now
// derives role itself from real judge/mentor/host-org data and ignores
// whatever the client sends; this hook no longer sends a role at all and just
// reads back whatever the server actually granted.
//
// Moved out of the old monolithic page.tsx into its own hook so each
// [slug]/venue, [slug]/venue/brandberg, [slug]/organizer, and [slug]/spectate
// route can issue its own token on mount, instead of a token being threaded
// through in-memory view state from a parent component.
//
// `spectate: true` is the one field this hook still sends and the server
// actually honors — unlike the removed client-asserted `role`, this is safe
// to trust because it can only ever downgrade the caller to a strictly less
// privileged, read-only SPECTATOR role (never escalate one). The server
// enforces the resulting role server-side (venue-websocket-service rejects
// move/interact/chat/media-toggle for SPECTATOR), so this isn't just a UX
// hint — see hackathon-event-service's venue-tokens endpoint comment.
export function useVenueToken(eventId: string | null, options?: { spectate?: boolean }) {
  const { fetchApi, userId } = useApi();
  const spectate = options?.spectate ?? false;
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!eventId) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchApi(`/hackathon-events/events/${eventId}/venue-tokens`, {
      method: 'POST',
      body: JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + 2 * 60 * 60, spectate }),
    })
      .then((res) => {
        if (cancelled) return;
        const data = res.data as { error?: string; token?: string; role?: string } | null;
        if (!res.ok || data?.error || !data?.token || !data?.role) {
          setError(data?.error || 'Failed to issue venue token');
        } else {
          setToken(data.token);
          setRole(data.role);
        }
        setLoading(false);
      })
      .catch((e) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : 'Failed to issue venue token');
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId, fetchApi, userId, spectate]);

  return { token, role, error, loading };
}
