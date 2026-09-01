'use client';

import type { Prize } from '../../utils/types';

export function Prizes({ prizes }: { prizes: Prize[] }) {
  if (!prizes.length) return null;
  return (
    <section className="hq-section">
      <h2>Prizes</h2>
      <div className="hq-list">
        {prizes.map((prize) => (
          <div className="hq-list-row" key={prize.id}>
            <span>
              <span className="hq-prize-place">{prize.place ? `#${prize.place}` : 'Special'}</span>{' '}
              {prize.description}
            </span>
            <span className="hq-prize-amount">{prize.amount}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
