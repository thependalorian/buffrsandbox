'use client';

import type { Team } from '../../utils/types';

export function TeamInfo({ team }: { team: Team }) {
  return (
    <section className="hq-panel space-y-2 p-4">
      <h2 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-lg)' }}>
        {team.name}
      </h2>
      <p className="hq-text">Category: {(team.metadata?.project_category as string) || 'Open'}</p>
      <p className="hq-text">
        Looking for members: {(team.metadata?.looking_for_members as boolean) ? 'Yes' : 'No'}
      </p>
      <p className="hq-text-muted">{(team.metadata?.description as string) || ''}</p>
    </section>
  );
}
