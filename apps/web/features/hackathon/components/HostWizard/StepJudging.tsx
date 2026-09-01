'use client';

import type { WizardCriterion } from '../../utils/hostWizard';

// Per-event rubric (hackathon_judging_criteria: name, weight_pct, sort_order)
// — host-defined, not a global kernel rubric (docs/hackathon-service-design.md).
export function StepJudging({ items, onItemsChange }: { items: WizardCriterion[]; onItemsChange: (next: WizardCriterion[]) => void }) {
  const addItem = () => onItemsChange([...items, { name: '', weight_pct: '' }]);
  const updateItem = (i: number, patch: Partial<WizardCriterion>) =>
    onItemsChange(items.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const removeItem = (i: number) => onItemsChange(items.filter((_, idx) => idx !== i));
  const totalWeight = items.reduce((sum, c) => sum + (Number(c.weight_pct) || 0), 0);

  return (
    <div className="space-y-4 max-w-xl">
      <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)' }}>Judging criteria</h3>
      {items.map((item, i) => (
        <div key={i} className="flex gap-2">
          <input className="hq-field" style={{ flex: 1 }} placeholder="Criterion name" value={item.name} onChange={(e) => updateItem(i, { name: e.target.value })} />
          <input type="number" min={0} max={100} className="hq-field" style={{ width: '6rem' }} placeholder="Weight %" value={item.weight_pct} onChange={(e) => updateItem(i, { weight_pct: e.target.value })} />
          <button type="button" onClick={() => removeItem(i)} className="hq-btn-ghost-sm">Remove</button>
        </div>
      ))}
      <button type="button" onClick={addItem} className="hq-btn-ghost-sm">Add criterion</button>
      <p className={totalWeight === 100 || items.length === 0 ? 'hq-text-muted' : 'hq-error-text'} style={{ fontSize: 'var(--buffr-text-xs)' }}>
        Total weight: {totalWeight}% {items.length > 0 && totalWeight !== 100 && '(should add up to 100%)'}
      </p>
    </div>
  );
}
