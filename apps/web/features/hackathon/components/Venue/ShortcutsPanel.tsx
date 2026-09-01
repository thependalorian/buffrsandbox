'use client';

import { useState } from 'react';

const SHORTCUTS: Array<[string, string]> = [
  ['Arrow keys / WASD', 'Move your avatar'],
  ['Click an object', 'Interact (schedule, sponsors, gallery, mentor desk...)'],
  ['Click a portal', 'Change room'],
];

export function ShortcutsPanel() {
  const [open, setOpen] = useState(false);
  return (
    <div className="hq-shortcuts">
      <button onClick={() => setOpen((v) => !v)} className="hq-btn-ghost-sm" aria-expanded={open}>
        {open ? 'Hide shortcuts' : 'Shortcuts'}
      </button>
      {open && (
        <div className="hq-panel hq-shortcuts-panel">
          <ul className="hq-list">
            {SHORTCUTS.map(([key, desc]) => (
              <li key={key} className="hq-list-row">
                <span className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)' }}>{key}</span>
                <span className="hq-text-muted">{desc}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
