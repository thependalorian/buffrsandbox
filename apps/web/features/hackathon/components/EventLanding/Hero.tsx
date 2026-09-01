'use client';

import type { Event } from '../../utils/types';
import { CountdownTimer } from '../shared/CountdownTimer';

// Corrected 2026-09-01 (docs/hackathon-service-design.md §4.3): added the
// countdown, and a subtle tiled floor-tile.png background instead of a plain
// panel. A "host badge" was also asked for here, but there is no host
// organization name/logo resolvable from `Event` or any hook today (org_id
// is an opaque id, and host_bank_organizations data isn't exposed anywhere
// in features/hackathon) — real gap, not rendered rather than shown as a
// blank or fabricated label.
export function Hero({ event }: { event: Event }) {
  const now = Date.now();
  const startsAt = event.starts_at ? new Date(event.starts_at).getTime() : null;
  const endsAt = event.ends_at ? new Date(event.ends_at).getTime() : null;
  const countdownTarget = startsAt && now < startsAt ? event.starts_at : endsAt && now < endsAt ? event.ends_at : null;

  return (
    <section className="hq-hero hq-hero-tiled space-y-4">
      <h1>{event.title}</h1>
      <p>{event.challenge_brief}</p>
      <div className="hq-meta">
        {event.starts_at && (
          <span>
            Starts {new Date(event.starts_at).toLocaleString('en-NA', { timeZone: 'Africa/Windhoek' })}
          </span>
        )}
        {event.ends_at && (
          <span>
            Ends {new Date(event.ends_at).toLocaleString('en-NA', { timeZone: 'Africa/Windhoek' })}
          </span>
        )}
        {event.max_teams && <span>Max teams {event.max_teams}</span>}
      </div>
      {countdownTarget && (
        <div>
          <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', marginRight: '0.5rem' }}>
            {startsAt && now < startsAt ? 'Starts in' : 'Ends in'}
          </span>
          <CountdownTimer target={countdownTarget} />
        </div>
      )}
    </section>
  );
}
