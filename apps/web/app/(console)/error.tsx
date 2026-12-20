"use client";

import Link from "next/link";
import { Button, ErrorBanner } from "../../components/ui";
import { copy } from "../../lib/copy";

/** A failed route renders inside the console shell, so navigation, sign-out and the other routes stay usable. */
export default function ConsoleError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="app-main-inner">
      <h1>{copy.boundary.errorTitle}</h1>
      <ErrorBanner message={copy.boundary.errorBody} />
      <p>
        <Button onClick={() => reset()}>{copy.boundary.retry}</Button>{" "}
        <Link href="/" className="btn btn-ghost">
          {copy.boundary.backHome}
        </Link>
      </p>
    </div>
  );
}
