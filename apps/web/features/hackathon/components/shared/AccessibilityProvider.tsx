'use client';

// Minimal stub, not a full a11y framework — no AccessibilityProvider exists
// anywhere else in apps/web to reuse (checked before writing this). Ships a
// real skip-link (the one piece of route-level a11y every page benefits from
// with zero per-page wiring); a focus-trap/live-region system for the venue's
// canvas and modals is real, unbuilt follow-up work, not hidden here.
export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#hq-main-content" className="hq-skip-link">
        Skip to content
      </a>
      {children}
    </>
  );
}
