'use client';

import type { InteractiveObject as InteractiveObjectType } from '../../utils/types';

export function InteractiveObject({
  objectData,
  onClick,
}: {
  objectData: InteractiveObjectType;
  onClick?: (id: number) => void;
}) {
  return (
    <div
      className="absolute cursor-pointer transition-colors"
      style={{
        left: objectData.x * 32,
        top: objectData.y * 32,
        width: objectData.width * 32,
        height: objectData.height * 32,
        border: '2px solid var(--hq-amber)',
        background: 'var(--hq-amber-dim)',
      }}
      onClick={() => onClick?.(objectData.id)}
      title={objectData.name}
    >
      <span className="text-[10px] p-1 block truncate" style={{ color: 'var(--hq-amber)' }}>{objectData.name}</span>
    </div>
  );
}
