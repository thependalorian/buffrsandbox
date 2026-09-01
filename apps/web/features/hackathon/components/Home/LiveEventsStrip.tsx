'use client';

import type { Event } from '../../utils/types';
import { copy } from '../../../../lib/copy';

// `hackathon_event_status` domain — corrected 2026-09-01 (Schema
// Reconciliation §1 in docs/hackathon-service-design.md): the real domain
// enforced by hackathon-event-service's VALID_TRANSITIONS is
// DRAFT → REGISTRATION_OPEN → REGISTRATION_CLOSED → ACTIVE →
// SUBMISSIONS_CLOSED → JUDGING → COMPLETED, not the OPEN/JUDGING/CLOSED
// values this file previously filtered on (which matched a stale
// type_definition seed row, not the code that actually enforces
// transitions). "Live now" means registration is open or the event is
// actually running/judging, not still a draft or already finished.
const LIVE_STATUSES = new Set(['REGISTRATION_OPEN', 'REGISTRATION_CLOSED', 'ACTIVE', 'SUBMISSIONS_CLOSED', 'JUDGING']);

export function LiveEventsStrip({ events, onSelect }: { events: Event[]; onSelect: (eventId: string) => void }) {
  const t = copy.hackathon.home;
  const live = events.filter((e) => LIVE_STATUSES.has(e.status));

  return (
    <section className="hq-section">
      <h2>{t.liveNowTitle}</h2>
      {live.length === 0 ? (
        <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>{t.liveNowEmpty}</p>
      ) : (
        <div className="home-grid">
          {live.map((event) => (
            <button
              key={event.id}
              onClick={() => onSelect(event.id)}
              className="home-tile"
              style={{ textAlign: 'left', cursor: 'pointer', width: '100%', font: 'inherit', appearance: 'none' }}
            >
              <strong>{event.title}</strong>
              <span className="hq-pill">{event.status}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
