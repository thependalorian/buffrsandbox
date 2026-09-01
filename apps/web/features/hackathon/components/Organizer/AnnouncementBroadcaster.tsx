'use client';

import { useState } from 'react';
import { useApi } from '../../../../lib/api';

/**
 * Real megaphone action (2026-09-01) — POST/GET /events/:id/announcements on
 * hackathon-event-service already exist (docs/hackathon-service-design.md
 * §6.1's "Megaphone" object); this is the first UI wired to them.
 * Organizer-only per the real permission matrix — enforcement belongs
 * server-side (this component just doesn't render the form for other roles;
 * a role check on the endpoint itself is a separate, real gap worth flagging
 * rather than assuming this UI-level gate is the actual security boundary).
 */
export function AnnouncementBroadcaster({ eventId }: { eventId: string }) {
  const { fetchApi, userId } = useApi();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const broadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!body.trim()) return;
    setSending(true);
    setSent(false);
    await fetchApi(`/hackathon-events/events/${encodeURIComponent(eventId)}/announcements`, {
      method: 'POST',
      body: JSON.stringify({ author_user_id: userId, title: title.trim() || 'Announcement', body: body.trim() }),
    });
    setTitle('');
    setBody('');
    setSending(false);
    setSent(true);
  };

  return (
    <form onSubmit={broadcast} className="hq-panel p-3" style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Broadcast an announcement
      </h3>
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Title (optional)"
        className="hq-field"
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <input
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message to everyone at this event…"
          className="hq-field"
          style={{ flex: 1 }}
        />
        <button type="submit" disabled={sending || !body.trim()} className="hq-btn-accent">
          {sending ? 'Sending…' : 'Broadcast'}
        </button>
      </div>
      {sent && <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', color: 'var(--hq-signal-green)' }}>Sent.</p>}
    </form>
  );
}
