'use client';

const TIER_COLORS: Record<string, { fill: string; ring: string }> = {
  BRONZE: { fill: '#cd7f32', ring: '#8a5423' },
  SILVER: { fill: '#c7ccd1', ring: '#8b9096' },
  GOLD: { fill: '#f5c542', ring: '#a8801b' },
};

function tierFor(type: string): { fill: string; ring: string } | null {
  for (const tier of Object.keys(TIER_COLORS)) {
    if (type.includes(tier)) return TIER_COLORS[tier];
  }
  return null;
}

function Medallion({ earned, tier }: { earned: boolean; tier: { fill: string; ring: string } | null }) {
  // Keep in sync by hand with globals.css's --hq-signal-green/--hq-void-raised/
  // --hq-border/--hq-ink-muted — SVG fill/stroke can't reference a CSS variable.
  const fill = earned ? tier?.fill ?? '#5a9c7c' : '#1c1a17';
  const ring = earned ? tier?.ring ?? '#3f7d61' : 'rgba(255, 255, 255, 0.10)';
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10" fill={fill} stroke={ring} strokeWidth="1.5" />
      <path
        d="M8 12.5l2.5 2.5L16 9.5"
        fill="none"
        stroke={earned ? '#121110' : '#92897d'}
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Badge({
  label,
  earned,
  type,
}: {
  label: string;
  earned: boolean;
  type?: string;
}) {
  const tier = type ? tierFor(type) : null;
  return (
    <span className={`inline-flex items-center gap-1.5 ${earned ? 'hq-badge-earned' : 'hq-badge-muted'}`}>
      <Medallion earned={earned} tier={tier} />
      {label}
    </span>
  );
}
