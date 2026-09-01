'use client';

import type { useEventExtras } from '../../hooks/useEventExtras';

/**
 * Real content behind interactive objects instead of a click that does nothing
 * beyond broadcasting an event — Gather.town's "Custom Objects" can embed a
 * website/board/video; this is the achievable equivalent without embed
 * infrastructure: known objects show the real data already fetched for this
 * page (schedule, sponsors, prizes, mentor queue, gallery wall). Unrecognized
 * objects (map furniture with no backing data source, e.g. the
 * whiteboard/stage) show their name only — honest about not having content
 * behind them yet.
 *
 * Extracted out of the old monolithic app/hackathons/page.tsx into a real
 * component file (it's a reusable panel, not routing glue) as part of the
 * [slug]/venue route extraction.
 */
export function VenueObjectPanel({
  object,
  schedule,
  sponsors,
  prizes,
  publicSubmissions,
  onOpenQueue,
  onClose,
}: {
  object: { id?: number; name?: string };
  schedule: ReturnType<typeof useEventExtras>['schedule'];
  sponsors: ReturnType<typeof useEventExtras>['sponsors'];
  prizes: ReturnType<typeof useEventExtras>['prizes'];
  publicSubmissions: ReturnType<typeof useEventExtras>['publicSubmissions'];
  onOpenQueue: () => void;
  onClose: () => void;
}) {
  const name = object.name || 'Object';
  let body: React.ReactNode = <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No additional content for this object yet.</p>;

  if (name === 'Schedule Board') {
    body = schedule.length ? (
      <ul className="hq-text space-y-1" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        {schedule.map((s) => (
          <li key={s.id}>
            Day {s.day}, {s.time} — {s.event}
          </li>
        ))}
      </ul>
    ) : (
      <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No schedule published yet.</p>
    );
  } else if (name === 'Buffr RegLens Booth') {
    // RegLens is a real Buffr product (apps/buffr-reglens-service), not scope
    // creep — its real info surface is the "reglens" tab of the Sandbox
    // console's Observation Deck (app/(console)/observation/page.tsx), which
    // now supports ?tab= deep-linking (added alongside this). This is an
    // explicit, visible cross-product link, never an implicit blend of the
    // two separate products (Goal #3).
    body = (
      <div className="space-y-2">
        <p className="hq-text" style={{ fontSize: 'var(--buffr-text-sm)' }}>
          Buffr RegLens turns pre-rulemaking policy sludge into structured findings for regulators. Try it on the Sandbox's Observation Deck.
        </p>
        <a href="/observation?tab=reglens" className="hq-btn-accent" style={{ display: 'inline-block' }}>
          Open RegLens
        </a>
      </div>
    );
  } else if (name.startsWith('Sponsor Booth')) {
    body = sponsors.length ? (
      <ul className="hq-text space-y-1" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        {sponsors.map((s) => (
          <li key={s.id}>{s.name}{s.booth_id ? ` — booth ${s.booth_id}` : ''}</li>
        ))}
      </ul>
    ) : (
      <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No sponsors listed yet.</p>
    );
  } else if (name.startsWith('Gallery Wall')) {
    // Real GET /events/:id/submissions/public on hackathon-submission-service
    // — every non-DRAFT submission's title+description, visible to everyone,
    // no opt-in (see useEventExtras.ts and docs/hackathon-service-design.md
    // for why there's no per-team toggle here).
    body = publicSubmissions.length ? (
      <ul className="hq-text space-y-2" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        {publicSubmissions.map((s) => (
          <li key={s.id}>
            <span className="hq-text">{s.title}</span>
            {s.description && (
              <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', margin: '0.15rem 0 0' }}>
                {s.description}
              </p>
            )}
          </li>
        ))}
      </ul>
    ) : (
      <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No submissions to show yet.</p>
    );
  } else if (name === 'Leaderboard Kiosk') {
    body = <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>See the live leaderboard below.</p>;
  } else if (name === 'Mentor Desk') {
    body = (
      <button onClick={onOpenQueue} className="hq-btn-accent">
        Join mentor queue
      </button>
    );
  } else if (prizes.length && (name === 'Main Stage' || name.includes('Prize'))) {
    body = (
      <ul className="hq-text space-y-1" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        {prizes.map((p) => (
          <li key={p.id}>{p.place ? `#${p.place}` : 'Special'}: {p.amount} — {p.description}</li>
        ))}
      </ul>
    );
  }

  return (
    <div className="hq-panel p-4">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)' }}>{name}</h3>
        <button onClick={onClose} className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
          Close
        </button>
      </div>
      {body}
    </div>
  );
}
