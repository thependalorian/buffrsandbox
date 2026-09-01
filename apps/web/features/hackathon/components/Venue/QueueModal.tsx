'use client';

import { useState } from 'react';
import { useApi } from '../../../../lib/api';

export function QueueModal({ eventId, onClose }: { eventId: string; onClose?: () => void }) {
  const { fetchApi } = useApi();
  const [status, setStatus] = useState<'idle' | 'joining' | 'joined' | 'error'>('idle');
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [topic, setTopic] = useState('');

  const joinQueue = async () => {
    setStatus('joining');
    const res = await fetchApi(`/hackathon-teams/events/${eventId}/mentor-queue`, {
      method: 'POST',
      body: JSON.stringify({ topic: topic.trim() || undefined }),
    });
    const data = res.data as { error?: string; queue_position?: number } | null;
    if (!res.ok || data?.error) {
      setStatus('error');
      return;
    }
    setQueuePosition(data?.queue_position ?? null);
    setStatus('joined');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div className="hq-panel w-full max-w-md p-6 space-y-4">
        <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-lg)' }}>
          Mentor Queue
        </h3>
        {status === 'joined' && (
          <p className="hq-text">
            You're in the queue{queuePosition ? ` — position ${queuePosition}` : ''}. A mentor will claim your
            request shortly.
          </p>
        )}
        {status === 'error' && <p className="hq-error-text">Couldn't join the queue. Try again.</p>}
        {(status === 'idle' || status === 'joining' || status === 'error') && (
          <div className="space-y-2">
            <p className="hq-text">Join the queue to speak with a mentor during office hours.</p>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="What do you need help with? (optional)"
              className="hq-field"
              style={{ width: '100%' }}
            />
          </div>
        )}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="hq-btn-ghost-sm">
            Close
          </button>
          {status !== 'joined' && (
            <button onClick={joinQueue} disabled={status === 'joining'} className="hq-btn-accent">
              {status === 'joining' ? 'Joining…' : 'Join queue'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
