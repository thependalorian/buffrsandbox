import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="page page-error">
      <h1 className="page-title">Page not found</h1>
      <p className="page-lead">
        This page does not exist, or has moved. Try the sandbox overview or
        head back home.
      </p>
      <div className="page-error-actions">
        <Link className="btn btn-primary" href="/">
          Back to home
        </Link>
        <Link className="btn" href="/sandbox">
          The Sandbox
        </Link>
      </div>
    </main>
  );
}
