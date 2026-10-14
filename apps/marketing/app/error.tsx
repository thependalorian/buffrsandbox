"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="page page-error">
      <h1 className="page-title">Something went wrong</h1>
      <p className="page-lead">
        The page failed to load. You can try again, or head back home.
      </p>
      <div className="page-error-actions">
        <button className="btn btn-primary" onClick={() => reset()}>
          Try again
        </button>
        <a className="btn" href="/">
          Back to home
        </a>
      </div>
    </main>
  );
}
