'use client';

type Status = 'connected' | 'connecting' | 'disconnected' | 'error';

const LABELS: Record<Status, string> = {
  connected: 'Connected',
  connecting: 'Connecting…',
  disconnected: 'Disconnected',
  error: 'Connection error',
};

const DOT_COLORS: Record<Status, string> = {
  connected: 'var(--hq-signal-green)',
  connecting: 'var(--hq-amber)',
  disconnected: 'var(--hq-ink-muted)',
  error: 'var(--hq-ember)',
};

export function StatusIndicator({ status, detail }: { status: Status; detail?: string }) {
  return (
    <span className="hq-status-indicator" title={detail}>
      <span aria-hidden="true" className="hq-status-dot" style={{ background: DOT_COLORS[status] }} />
      <span className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>{LABELS[status]}</span>
    </span>
  );
}
