'use client';

import type { WizardBasics, WizardScheduleItem } from '../../utils/hostWizard';

export function StepSchedule({
  basics,
  onBasicsChange,
  items,
  onItemsChange,
}: {
  basics: WizardBasics;
  onBasicsChange: (next: WizardBasics) => void;
  items: WizardScheduleItem[];
  onItemsChange: (next: WizardScheduleItem[]) => void;
}) {
  const addItem = () => onItemsChange([...items, { day: '1', time: '', event: '' }]);
  const updateItem = (i: number, patch: Partial<WizardScheduleItem>) =>
    onItemsChange(items.map((item, idx) => (idx === i ? { ...item, ...patch } : item)));
  const removeItem = (i: number) => onItemsChange(items.filter((_, idx) => idx !== i));

  return (
    <div className="space-y-4 max-w-xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Start date</label>
          <input
            type="datetime-local"
            className="hq-field"
            style={{ width: '100%', marginTop: '0.25rem' }}
            value={basics.start_date}
            onChange={(e) => onBasicsChange({ ...basics, start_date: e.target.value })}
          />
        </div>
        <div>
          <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>End date</label>
          <input
            type="datetime-local"
            className="hq-field"
            style={{ width: '100%', marginTop: '0.25rem' }}
            value={basics.end_date}
            onChange={(e) => onBasicsChange({ ...basics, end_date: e.target.value })}
          />
        </div>
      </div>

      <div>
        <h3 className="hq-text" style={{ fontFamily: 'var(--buffr-font-mono)', fontSize: 'var(--buffr-text-sm)', marginBottom: 'var(--buffr-space-2)' }}>Agenda</h3>
        {items.map((item, i) => (
          <div key={i} className="flex gap-2" style={{ marginBottom: 'var(--buffr-space-2)' }}>
            <input className="hq-field" style={{ width: '4rem' }} placeholder="Day" value={item.day} onChange={(e) => updateItem(i, { day: e.target.value })} />
            <input className="hq-field" style={{ width: '8rem' }} placeholder="Time" value={item.time} onChange={(e) => updateItem(i, { time: e.target.value })} />
            <input className="hq-field" style={{ flex: 1 }} placeholder="Agenda item" value={item.event} onChange={(e) => updateItem(i, { event: e.target.value })} />
            <button type="button" onClick={() => removeItem(i)} className="hq-btn-ghost-sm">Remove</button>
          </div>
        ))}
        <button type="button" onClick={addItem} className="hq-btn-ghost-sm">Add agenda item</button>
      </div>
    </div>
  );
}
