'use client';

import type { Event } from '../../utils/types';
import { copy } from '../../../../lib/copy';

// Real client-side aggregation over the already-fetched events list — there
// is no aggregate /events/stats endpoint on hackathon-event-service, so this
// is not a second network call, and every number here is derived from real
// event rows (zero-state safe: an empty events array renders all zeros
// rather than a blank section).
export function StatsBand({ events }: { events: Event[] }) {
  const t = copy.hackathon.home;
  const totalEvents = events.length;
  // Real hackathon_event_status domain (corrected 2026-09-01, Schema
  // Reconciliation §1) — was OPEN/JUDGING, which the live code never
  // actually produces.
  const liveEvents = events.filter((e) =>
    ['REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'ACTIVE', 'SUBMISSIONS_CLOSED', 'JUDGING'].includes(e.status),
  ).length;
  const totalCapacity = events.reduce((sum, e) => sum + (e.max_teams || 0), 0);

  return (
    <section className="hq-section">
      <h2>{t.statsTitle}</h2>
      <div className="hq-stats-grid">
        <div className="hq-stat">
          <strong>{totalEvents}</strong>
          <span>Events hosted</span>
        </div>
        <div className="hq-stat">
          <strong>{liveEvents}</strong>
          <span>Live right now</span>
        </div>
        <div className="hq-stat">
          <strong>{totalCapacity}</strong>
          <span>Team seats across all events</span>
        </div>
      </div>
    </section>
  );
}
