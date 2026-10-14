import Link from "next/link";

export default function NotFound() {
  return (
    <main style={{ padding: "4rem 1.5rem", textAlign: "center" }}>
      <h1>Page not found</h1>
      <p>This page does not exist, or you don&apos;t have access to it.</p>
      <p>
        <Link href="/">Back to console</Link>
      </p>
    </main>
  );
}
