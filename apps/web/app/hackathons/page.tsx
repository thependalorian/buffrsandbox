'use client';

import { useRouter } from 'next/navigation';
import { PageHeader, EmptyState, Skeleton } from '../../components/ui';
import {
  HomeHero,
  LiveEventsStrip,
  HowItWorks,
  VenueShowcase,
  GamificationShowcase,
  StatsBand,
  FinalCta,
  useEvents,
} from '@/features/hackathon';

// Events Index — the rest of the product (event detail, register, team
// dashboard, judge, venue, organizer) now lives under real routes at
// app/hackathons/[slug]/... instead of in-memory view state here.
export default function HackathonsPage() {
  const router = useRouter();
  const { events, loading } = useEvents();

  if (loading) {
    return (
      <>
        <PageHeader title="Buffr HQ" description="Each host sets its own theme, judging criteria, and prizes." />
        <Skeleton width="60%" />
      </>
    );
  }

  const scrollToEvents = () => document.getElementById('hq-live-events')?.scrollIntoView({ behavior: 'smooth' });
  const goHost = () => router.push('/hackathons/create');
  const openEvent = (eventId: string) => {
    const event = events.find((e) => e.id === eventId);
    if (event) router.push(`/hackathons/${event.slug}`);
  };

  return (
    <>
      <PageHeader title="Buffr HQ" description="Each host sets its own theme, judging criteria, and prizes." />
      <HomeHero onBrowse={scrollToEvents} onHost={goHost} />
      <div id="hq-live-events">
        {events.length === 0 ? (
          <EmptyState title="No hackathons published yet" detail="Once a host publishes an event, it shows up here." />
        ) : (
          <LiveEventsStrip events={events} onSelect={openEvent} />
        )}
      </div>
      <HowItWorks />
      <VenueShowcase />
      <GamificationShowcase />
      <StatsBand events={events} />
      <FinalCta onBrowse={scrollToEvents} onHost={goHost} />
    </>
  );
}
