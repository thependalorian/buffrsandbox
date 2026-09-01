'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button } from '../../../../components/ui';
import { copy } from '../../../../lib/copy';
import { useApi } from '../../../../lib/api';
import { useEventBySlug, ParticipantForm, TeamSelection, AvatarCustomizer } from '@/features/hackathon';

type Step = 'profile' | 'team' | 'avatar';

// Replaces the old monolithic page.tsx's `view.name === 'register'` branch —
// a 3-step flow with local step state (no URL sub-routes needed here, same
// reasoning docs/hackathon-service-design.md gives for treating the avatar
// customizer as "the last step before entering venue" rather than its own
// route).
export default function RegisterPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { userId } = useApi();
  const { event, loading, notFound } = useEventBySlug(slug);
  const [step, setStep] = useState<Step>('profile');
  const [teamId, setTeamId] = useState<string | null>(null);
  const t = copy.hackathon.register;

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
      <PageHeader
        title={t.title}
        actions={<Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}`)}>← Back to event</Button>}
      />
      {step === 'profile' && (
        <ParticipantForm eventId={event.id} onComplete={() => setStep('team')} />
      )}
      {step === 'team' && (
        <TeamSelection
          eventId={event.id}
          userId={userId}
          onJoined={(joinedTeamId) => {
            setTeamId(joinedTeamId);
            setStep('avatar');
          }}
        />
      )}
      {step === 'avatar' && (
        <AvatarCustomizer
          eventId={event.id}
          onComplete={() => {
            if (teamId) {
              router.push(`/hackathons/${slug}/team/${teamId}`);
            } else {
              router.push(`/hackathons/${slug}`);
            }
          }}
        />
      )}
    </>
  );
}
