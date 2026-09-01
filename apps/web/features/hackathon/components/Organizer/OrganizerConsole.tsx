'use client';

import type { useVenue } from '../../hooks/useVenue';
import { useOrganizerMetrics } from '../../hooks/useOrganizerMetrics';
import { AnnouncementBroadcaster } from './AnnouncementBroadcaster';
import { ModerationPanel } from './ModerationPanel';
import { zoneLabelForRoom, isTeamRoomKey, ROOM_CAPACITY, capacityForRoom } from '../../utils/roomMaps';

/**
 * Real organizer console — a prior design blueprint proposed this backed by
 * invented `/metrics`/`/moderation` endpoints that don't exist anywhere in
 * the backend. This version composes real metrics from real endpoints (see
 * useOrganizerMetrics.ts) and real moderation over the venue socket (see
 * venue-websocket-service's moderation-mute/moderation-kick handlers).
 *
 * Room occupancy (2026-09-01, Schema Reconciliation §2) is real now too,
 * reading venue-websocket-service's live in-memory roster — see that
 * hook's comment for what closed to make this possible (a dead HTTP
 * handler and a cross-event room-state isolation bug).
 */
export function OrganizerConsole({ eventId, venue }: { eventId: string; venue: ReturnType<typeof useVenue> }) {
  const { metrics, loading } = useOrganizerMetrics(eventId);

  return (
    <div className="space-y-4">
      <div className="hq-section">
        <h2>Event metrics</h2>
        {loading ? (
          <p className="hq-text-muted">Loading…</p>
        ) : (
          <div className="hq-list">
            <div className="hq-list-row">
              <span>Teams formed</span>
              <span className="hq-prize-amount">{metrics.teamCount}</span>
            </div>
            {Object.entries(metrics.submissionsByStatus).map(([status, count]) => (
              <div className="hq-list-row" key={status}>
                <span>Submissions — {status}</span>
                <span className="hq-prize-amount">{count}</span>
              </div>
            ))}
            <div className="hq-list-row">
              <span>Scored (judging progress)</span>
              <span className="hq-prize-amount">
                {metrics.scoredCount}/{metrics.totalLeaderboardEntries}
              </span>
            </div>
          </div>
        )}
        <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', marginTop: '0.5rem' }}>
          Participant headcount and survey-response counts aren't shown — no backend endpoint exists for either yet.
        </p>
      </div>
      <div className="hq-section">
        <h2>Room occupancy</h2>
        {metrics.roomOccupancy.length === 0 ? (
          <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-sm)' }}>No one is currently in the venue.</p>
        ) : (
          <div className="hq-list">
            {metrics.roomOccupancy.map((r) => {
              // Team rooms are dynamic per-team keys (`team-room:{team_id}`,
              // 2026-09-01 — see teamRoomKeyFor in
              // apps/venue-websocket-service/src/main.ts) backed by the real
              // 14x12=168-tile team-room-template.json, correctly sized for
              // a 5-6 person team per the same 20-40-tiles-per-occupant
              // formula used everywhere else — unlike the old fixed
              // team-room-* maps this replaced, their capacity math is now
              // real and the over-capacity flag applies to them too.
              const isTeamRoom = isTeamRoomKey(r.room);
              const capacity = capacityForRoom(r.room);
              return (
                <div className="hq-list-row" key={r.room}>
                  <span>{zoneLabelForRoom(r.room)}</span>
                  <span className={r.count > capacity.cramped ? 'hq-error-text' : 'hq-prize-amount'}>
                    {r.count}
                    {r.count > capacity.cramped && ' (over comfortable capacity)'}
                    {isTeamRoom && <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}> (team room)</span>}
                  </span>
                </div>
              );
            })}
          </div>
        )}
        <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', marginTop: '0.5rem' }}>
          Comfortable capacity for shared zones: ~{ROOM_CAPACITY.comfortable} (up to {ROOM_CAPACITY.cramped}
          before it feels cramped) — Gather.town's own published 20-40-tiles-per-person guidance applied to
          this venue's real 40x30 room size. Quiet Corner is a real, correctly-sized 40-tile room (comfortable
          for {capacityForRoom('quiet-corner').comfortable}, cramped past {capacityForRoom('quiet-corner').cramped}) —
          its own capacity above is real per-room math, not the shared-zone number. Team rooms (2026-09-01) are
          now a real 14x12=168-tile template sized for a 5-6 person team (comfortable for{' '}
          {capacityForRoom('team-room:template').comfortable}, cramped past {capacityForRoom('team-room:template').cramped}),
          so the over-capacity flag above is real per-room math for them too, not the shared-zone number.
        </p>
      </div>
      <AnnouncementBroadcaster eventId={eventId} />
      <ModerationPanel venue={venue} />
    </div>
  );
}
