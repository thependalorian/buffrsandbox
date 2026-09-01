'use client';

import type { WizardPrize, WizardSponsor } from '../../utils/hostWizard';

// Sponsors live in this step alongside prizes rather than getting a 6th step
// of their own — the design doc names 5 steps (Basics, Schedule, Judging,
// Prizes, Review), and EventLanding already pairs Prizes+Sponsors on the
// event page, so this mirrors that grouping. Mentors are deliberately not
// collected here — see utils/hostWizard.ts's comment on why a free-text
// mentor field would be dishonest against the real user_id-keyed endpoint.
export function StepPrizes({
  prizes,
  onPrizesChange,
  sponsors,
  onSponsorsChange,
}: {
  prizes: WizardPrize[];
  onPrizesChange: (next: WizardPrize[]) => void;
  sponsors: WizardSponsor[];
  onSponsorsChange: (next: WizardSponsor[]) => void;
}) {
  const addPrize = () => onPrizesChange([...prizes, { place: String(prizes.length + 1), amount: '', description: '' }]);
  const updatePrize = (i: number, patch: Partial<WizardPrize>) =>
    onPrizesChange(prizes.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const removePrize = (i: number) => onPrizesChange(prizes.filter((_, idx) => idx !== i));

  const addSponsor = () => onSponsorsChange([...sponsors, { name: '', logo_url: '', booth_id: '' }]);
  const updateSponsor = (i: number, patch: Partial<WizardSponsor>) =>
    onSponsorsChange(sponsors.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const removeSponsor = (i: number) => onSponsorsChange(sponsors.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-6 max-w-xl">
      <div className="space-y-4">
        <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)' }}>Prizes</h3>
        {prizes.map((item, i) => (
          <div key={i} className="flex gap-2">
            <input className="hq-field" style={{ width: '5rem' }} placeholder="Place" value={item.place} onChange={(e) => updatePrize(i, { place: e.target.value })} />
            <input className="hq-field" style={{ width: '8rem' }} placeholder="Amount" value={item.amount} onChange={(e) => updatePrize(i, { amount: e.target.value })} />
            <input className="hq-field" style={{ flex: 1 }} placeholder="Description" value={item.description} onChange={(e) => updatePrize(i, { description: e.target.value })} />
            <button type="button" onClick={() => removePrize(i)} className="hq-btn-ghost-sm">Remove</button>
          </div>
        ))}
        <button type="button" onClick={addPrize} className="hq-btn-ghost-sm">Add prize</button>
      </div>

      <div className="space-y-4">
        <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)' }}>Sponsors</h3>
        {sponsors.map((item, i) => (
          <div key={i} className="flex gap-2">
            <input className="hq-field" style={{ flex: 1 }} placeholder="Sponsor name" value={item.name} onChange={(e) => updateSponsor(i, { name: e.target.value })} />
            <input className="hq-field" style={{ flex: 1 }} placeholder="Logo URL (optional)" value={item.logo_url} onChange={(e) => updateSponsor(i, { logo_url: e.target.value })} />
            <input className="hq-field" style={{ width: '8rem' }} placeholder="Booth ID (optional)" value={item.booth_id} onChange={(e) => updateSponsor(i, { booth_id: e.target.value })} />
            <button type="button" onClick={() => removeSponsor(i)} className="hq-btn-ghost-sm">Remove</button>
          </div>
        ))}
        <button type="button" onClick={addSponsor} className="hq-btn-ghost-sm">Add sponsor</button>
      </div>
    </div>
  );
}
