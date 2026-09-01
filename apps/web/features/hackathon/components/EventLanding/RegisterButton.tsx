'use client';

import { useRouter } from 'next/navigation';

export function RegisterButton({ eventSlug }: { eventSlug: string }) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(`/hackathons/${eventSlug}/register`)}
      className="hq-btn-accent"
    >
      Register Now
    </button>
  );
}
