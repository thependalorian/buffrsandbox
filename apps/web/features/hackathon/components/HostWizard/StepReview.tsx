'use client';

import { VenueMapPreview } from '../Venue/VenueMapPreview';
import type { WizardDraft } from '../../utils/hostWizard';

// Embeds a live render of the default venue layout (lobby.json) so the host
// sees what participants will experience before publishing — per
// docs/hackathon-service-design.md §4.2, a live VenueMapPreview render, never
// a static screenshot.
export function StepReview({ draft }: { draft: WizardDraft }) {
  return (
    <div className="space-y-4 max-w-xl">
      <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)' }}>Review</h3>
      <ul className="hq-list">
        <li className="hq-list-row"><span className="hq-text-muted">Name</span><span className="hq-text">{draft.basics.name || '—'}</span></li>
        <li className="hq-list-row"><span className="hq-text-muted">Slug</span><span className="hq-text">{draft.basics.slug || '—'}</span></li>
        <li className="hq-list-row"><span className="hq-text-muted">Theme</span><span className="hq-text">{draft.basics.theme || '—'}</span></li>
        <li className="hq-list-row"><span className="hq-text-muted">Agenda items</span><span className="hq-text">{draft.schedule.length}</span></li>
        <li className="hq-list-row"><span className="hq-text-muted">Judging criteria</span><span className="hq-text">{draft.criteria.length}</span></li>
        <li className="hq-list-row"><span className="hq-text-muted">Prizes</span><span className="hq-text">{draft.prizes.length}</span></li>
        <li className="hq-list-row"><span className="hq-text-muted">Sponsors</span><span className="hq-text">{draft.sponsors.length}</span></li>
      </ul>
      <div>
        <p className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)', marginBottom: 'var(--buffr-space-2)' }}>
          This is the default venue every participant will walk into: Independence Avenue, the lobby.
        </p>
        <VenueMapPreview mapUrl="/hackathon-venue-maps/lobby.json" />
      </div>
    </div>
  );
}
