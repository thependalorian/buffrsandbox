'use client';

import { useState, useEffect, useCallback } from 'react';
import { useApi } from '../../../../lib/api';

type Comment = { id: string; author_user_id: string; body: string; created_at: string };

// Real backend existed with zero frontend anywhere (2026-09-01 punch-list
// item) — hackathon-submission-service's POST/GET submissions/:id/comments
// (0016_hackathon_collaboration.sql). Asynchronous discussion, not
// real-time chat (that's ChatOverlay's team/mentor tabs) — matches the
// design doc's own framing of comments as the achievable subset of
// "messaging" without a websocket/event-bus decision. Simple refresh-on-
// mount + optimistic append; the service does have a CommentsGateway for
// live push, not wired here to keep this addition scoped to the real gap
// asked for (a comment thread existing at all) rather than real-time delivery.
export function SubmissionComments({ submissionId }: { submissionId: string }) {
  const { fetchApi, userId } = useApi();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);

  const refresh = useCallback(() => {
    fetchApi(`/hackathon-submissions/submissions/${submissionId}/comments`).then((res) => {
      const data = res.data as { comments?: Comment[] } | null;
      setComments(data?.comments || []);
      setLoading(false);
    });
  }, [submissionId, fetchApi]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const post = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed) return;
    setPosting(true);
    const res = await fetchApi(`/hackathon-submissions/submissions/${submissionId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ author_user_id: userId, body: trimmed }),
    });
    setPosting(false);
    if (res.ok) {
      setBody('');
      refresh();
    }
  };

  return (
    <section className="hq-panel space-y-2 p-4">
      <h3 className="hq-text-muted" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-xs)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
        Discussion
      </h3>
      {loading ? (
        <p className="hq-text-muted">Loading…</p>
      ) : comments.length === 0 ? (
        <p className="hq-text-muted">No comments yet.</p>
      ) : (
        <ul className="hq-text space-y-2" style={{ fontSize: 'var(--buffr-text-sm)' }}>
          {comments.map((c) => (
            <li key={c.id}>
              <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>{c.author_user_id}</span>
              <p style={{ margin: '0.15rem 0 0' }}>{c.body}</p>
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={post} className="flex gap-2" style={{ marginTop: 'var(--buffr-space-2)' }}>
        <input
          className="hq-field"
          style={{ flex: 1 }}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Add a comment…"
          maxLength={2000}
        />
        <button type="submit" disabled={posting} className="hq-btn-ghost-sm">
          Post
        </button>
      </form>
    </section>
  );
}
