'use client';

import type { ScheduleItem } from '../../utils/types';
import { CountdownTimer } from '../shared/CountdownTimer';

/** hackathon_event_schedule stores day (1-indexed offset) + a free-text time-of-day
 *  string ("09:00"), not a full datetime — `new Date("09:00")` is an Invalid Date, so
 *  CountdownTimer was rendering "NaN:NaN:NaN". Real fix: derive the target datetime
 *  from the event's own starts_at plus the day offset and time-of-day. Timezone
 *  handling is best-effort (uses the browser's local interpretation of the
 *  constructed string, not the event's own `timezone` field, which isn't returned by
 *  GET /events/:id today) — accurate enough to stop showing garbage, not perfectly
 *  timezone-correct. */
function scheduleItemTarget(eventStartsAt: string | null, item: ScheduleItem): string | null {
  if (!eventStartsAt) return null;
  const start = new Date(eventStartsAt);
  if (Number.isNaN(start.getTime())) return null;
  const [hours, minutes] = item.time.split(':').map((n) => Number(n));
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  const target = new Date(start);
  target.setDate(target.getDate() + Math.max(0, item.day - 1));
  target.setHours(hours, minutes, 0, 0);
  return target.toISOString();
}

export function Schedule({ items, eventStartsAt }: { items: ScheduleItem[]; eventStartsAt?: string | null }) {
  if (!items.length) return null;
  const next = items[0];
  const nextTarget = next ? scheduleItemTarget(eventStartsAt ?? null, next) : null;
  return (
    <section className="hq-section">
      <h2>Schedule</h2>
      {next && (
        <div className="hq-meta" style={{ marginBottom: 'var(--buffr-space-3)' }}>
          <span>Next: {next.event}</span>
          {nextTarget && <CountdownTimer target={nextTarget} />}
        </div>
      )}
      <div className="hq-list">
        {items.map((item) => (
          <div className="hq-list-row" key={item.id}>
            <span>{item.event}</span>
            <span className="hq-prize-place">
              Day {item.day} · {item.time}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
