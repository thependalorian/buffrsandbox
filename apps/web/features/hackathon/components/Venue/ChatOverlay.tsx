'use client';

import { useState } from 'react';
import type { useVenue } from '../../hooks/useVenue';

type Tab = 'nearby' | 'team' | 'mentor';

/**
 * Three-tier chat (2026-09-01), matching Gather.town's real tiering: nearby
 * (proximity, ephemeral — the original tab, unchanged), team (persisted,
 * 0066_hackathon_chat.sql), mentor DM (persisted, same schema). `teamId` is
 * optional — when the caller doesn't have it yet (team lookup isn't wired
 * into VenueView yet), the Team tab disables gracefully rather than the
 * component breaking; same pattern for `mentorPeerUserId`.
 */
export function ChatOverlay({
  venue,
  teamId,
  mentorPeerUserId,
}: {
  venue: ReturnType<typeof useVenue>;
  teamId?: string;
  mentorPeerUserId?: string;
}) {
  const { messages, teamChatMessages, sendChat, sendTeamChat, state, userId } = venue;
  const [tab, setTab] = useState<Tab>('nearby');
  const [text, setText] = useState('');

  const teamMessages = teamId ? teamChatMessages.filter((m) => m.channel_type === 'TEAM') : [];
  const mentorMessages = mentorPeerUserId
    ? teamChatMessages.filter(
        (m) => m.channel_type === 'MENTOR_DM' && (m.sender_user_id === mentorPeerUserId || m.sender_user_id === userId),
      )
    : [];

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || state.status !== 'connected') return;
    if (tab === 'nearby') {
      sendChat(body);
    } else if (tab === 'team' && teamId) {
      sendTeamChat({ channelType: 'TEAM', teamId, body });
    } else if (tab === 'mentor' && mentorPeerUserId) {
      sendTeamChat({ channelType: 'MENTOR_DM', peerUserId: mentorPeerUserId, body });
    }
    setText('');
  };

  return (
    <div className="hq-panel flex h-64 flex-col">
      <div className="flex" style={{ borderBottom: '1px solid var(--hq-border)' }}>
        {(['nearby', 'team', 'mentor'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            disabled={(t === 'team' && !teamId) || (t === 'mentor' && !mentorPeerUserId)}
            className="hq-text-muted"
            style={{
              flex: 1,
              padding: '0.4rem',
              fontSize: 'var(--buffr-text-xs)',
              textTransform: 'capitalize',
              color: tab === t ? 'var(--hq-amber)' : undefined,
              borderBottom: tab === t ? '2px solid var(--hq-amber)' : '2px solid transparent',
              opacity: (t === 'team' && !teamId) || (t === 'mentor' && !mentorPeerUserId) ? 0.35 : 1,
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'nearby' && (
        <div className="hq-text-muted" style={{ padding: '0.35rem 0.55rem', fontSize: 'var(--buffr-text-xs)' }}>
          Only avatars near you see these messages, same as Gather.town's proximity model, but text instead of voice.
        </div>
      )}

      <div className="hq-text flex-1 overflow-y-auto p-2 space-y-1" style={{ fontSize: 'var(--buffr-text-sm)' }}>
        {tab === 'nearby' && (
          <>
            {messages.length === 0 && <div className="hq-text-muted">No messages yet — walk near someone and say hi.</div>}
            {messages.map((m, i) => (
              <div key={i}>
                <span className="hq-text-muted">{m.userId}:</span> {m.text}
              </div>
            ))}
          </>
        )}
        {tab === 'team' && (
          <>
            {teamMessages.length === 0 && <div className="hq-text-muted">No team messages yet.</div>}
            {teamMessages.map((m) => (
              <div key={m.id}>
                <span className="hq-text-muted">{m.sender_user_id}:</span> {m.body}
              </div>
            ))}
          </>
        )}
        {tab === 'mentor' && (
          <>
            {mentorMessages.length === 0 && <div className="hq-text-muted">No messages with this mentor yet.</div>}
            {mentorMessages.map((m) => (
              <div key={m.id}>
                <span className="hq-text-muted">{m.sender_user_id}:</span> {m.body}
              </div>
            ))}
          </>
        )}
      </div>

      <form onSubmit={send} className="flex gap-2" style={{ borderTop: '1px solid var(--hq-border)', padding: '0.5rem' }}>
        <input
          className="hq-field"
          style={{ flex: 1 }}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message..."
          disabled={state.status !== 'connected' || (tab === 'team' && !teamId) || (tab === 'mentor' && !mentorPeerUserId)}
        />
        <button
          type="submit"
          disabled={state.status !== 'connected' || (tab === 'team' && !teamId) || (tab === 'mentor' && !mentorPeerUserId)}
          className="hq-btn-accent"
        >
          Send
        </button>
      </form>
    </div>
  );
}
