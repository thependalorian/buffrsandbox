'use client';

import { Suspense, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { PageHeader, Button } from '../../../components/ui';
import {
  Hero,
  Schedule,
  Prizes,
  Sponsors,
  useEventBySlug,
  useEventExtras,
  VenuePreviewStrip,
} from '@/features/hackathon';

// Replaces the old monolithic page.tsx's EventDetailView — event identity now
// comes from the URL slug instead of in-memory view state.
export default function EventOverviewPage() {
  return (
    <Suspense fallback={<p className="hq-text-muted">Loading event…</p>}>
      <EventOverviewPageInner />
    </Suspense>
  );
}

// useSearchParams() (for ?notice=) requires a Suspense boundary above it at
// build time — split out so the outer default export can provide one.
function EventOverviewPageInner() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const accessNotice = searchParams.get('notice');
  const [teamIdInput, setTeamIdInput] = useState('');

  const { event, loading, notFound } = useEventBySlug(slug);
  const { prizes, sponsors, schedule } = useEventExtras(event?.id ?? null);

  if (notFound) {
    return (
      <>
        <PageHeader title="Event not found" actions={<Button variant="ghost" onClick={() => router.push('/hackathons')}>← All events</Button>} />
        <p className="hq-text-muted">No event matches this link.</p>
      </>
    );
  }

  if (loading || !event) {
    return <p className="hq-text-muted">Loading event…</p>;
  }

  return (
    <>
      <PageHeader title={event.title} actions={<Button variant="ghost" onClick={() => router.push('/hackathons')}>← All events</Button>} />
      {accessNotice && (
        <div className="hq-alert hq-alert-warning" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: 'var(--buffr-space-4)' }}>
          <span>{accessNotice}</span>
          <button onClick={() => router.replace(`/hackathons/${slug}`)} className="hq-text-muted" style={{ fontSize: 'var(--buffr-text-xs)' }}>
            Dismiss
          </button>
        </div>
      )}
      <Hero event={event} />
      <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <Schedule items={schedule} eventStartsAt={event.starts_at} />
        <div className="space-y-8">
          <Prizes prizes={prizes} />
          <Sponsors sponsors={sponsors} />
        </div>
      </div>
      <VenuePreviewStrip slug={slug} />
      <div className="hq-actions">
        <Button onClick={() => router.push(`/hackathons/${slug}/register`)} variant="ghost">Register</Button>
        <label className="sr-only" htmlFor="hq-team-id-input">Your team ID</label>
        <input
          id="hq-team-id-input"
          value={teamIdInput}
          onChange={(e) => setTeamIdInput(e.target.value)}
          placeholder="Your team ID"
          className="hq-input"
        />
        <Button
          variant="ghost"
          onClick={() => teamIdInput && router.push(`/hackathons/${slug}/team/${teamIdInput}`)}
          disabled={!teamIdInput}
        >
          Team Dashboard
        </Button>
        <Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}/judge`)}>Judge Portal</Button>
        <Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}/organizer`)}>Organizer Console</Button>
        <Button onClick={() => router.push(`/hackathons/${slug}/venue`)}>Enter Buffr HQ</Button>
      </div>
    </>
  );
}
