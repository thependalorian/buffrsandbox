"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
      <h1>Something went wrong</h1>
      <p>The console failed to load this view.</p>
      <button type="button" onClick={() => reset()}>
        Try again
      </button>
    </main>
  );
}
