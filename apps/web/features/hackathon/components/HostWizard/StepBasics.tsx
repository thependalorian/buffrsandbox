'use client';

import type { WizardBasics } from '../../utils/hostWizard';
import { slugify } from '../../utils/hostWizard';

export function StepBasics({ value, onChange }: { value: WizardBasics; onChange: (next: WizardBasics) => void }) {
  const set = <K extends keyof WizardBasics>(key: K, v: WizardBasics[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-4 max-w-xl">
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Event name</label>
        <input
          className="hq-field"
          style={{ width: '100%', marginTop: '0.25rem' }}
          value={value.name}
          onChange={(e) => {
            const name = e.target.value;
            // Only auto-fill the slug while the host hasn't hand-edited it —
            // once they've touched the slug field directly, stop overwriting it.
            const nextSlug = value.slug === slugify(value.name) ? slugify(name) : value.slug;
            onChange({ ...value, name, slug: nextSlug });
          }}
          required
        />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>URL slug</label>
        <input className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }} value={value.slug} onChange={(e) => set('slug', slugify(e.target.value))} required />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Description</label>
        <textarea className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }} value={value.description} onChange={(e) => set('description', e.target.value)} />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Theme</label>
        <input
          className="hq-field"
          style={{ width: '100%', marginTop: '0.25rem' }}
          value={value.theme}
          placeholder="e.g. Open, or your own theme"
          onChange={(e) => set('theme', e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Max teams</label>
          <input type="number" min={1} className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }} value={value.max_teams} onChange={(e) => set('max_teams', e.target.value)} />
        </div>
        <div>
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Min members/team</label>
          <input type="number" min={1} className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }} value={value.min_members_per_team} onChange={(e) => set('min_members_per_team', e.target.value)} />
        </div>
        <div>
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Max members/team</label>
          <input type="number" min={1} className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }} value={value.max_members_per_team} onChange={(e) => set('max_members_per_team', e.target.value)} />
        </div>
      </div>
    </div>
  );
}
