'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader, Button } from '../../../components/ui';
import { useApi } from '../../../lib/api';
import { StepBasics, StepSchedule, StepJudging, StepPrizes, StepReview } from '@/features/hackathon';
import { EMPTY_WIZARD_DRAFT, type WizardDraft } from '../../../features/hackathon/utils/hostWizard';

const STEPS = ['Basics', 'Schedule', 'Judging', 'Prizes', 'Review'] as const;
type StepName = (typeof STEPS)[number];

// Host Wizard (docs/hackathon-service-design.md §4.2). Real finding while
// building this (see utils/hostWizard.ts): POST /events only persists
// prizes/schedule/criteria into unread metadata, so publish makes one
// followup POST per item against each item's own real endpoint —
// hackathon-event-service for schedule/prizes, hackathon-judging-service for
// criteria — instead of relying on the nested payload silently doing nothing.
export default function HostWizardPage() {
  const router = useRouter();
  const { fetchApi } = useApi();
  const [stepIndex, setStepIndex] = useState(0);
  const [draft, setDraft] = useState<WizardDraft>(EMPTY_WIZARD_DRAFT);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const step: StepName = STEPS[stepIndex];

  const publish = async () => {
    setPublishing(true);
    setError(null);
    const eventRes = await fetchApi('/hackathon-events/events', {
      method: 'POST',
      body: JSON.stringify({
        name: draft.basics.name,
        slug: draft.basics.slug,
        description: draft.basics.description || undefined,
        theme: draft.basics.theme || undefined,
        start_date: draft.basics.start_date || undefined,
        end_date: draft.basics.end_date || undefined,
        max_teams: draft.basics.max_teams ? Number(draft.basics.max_teams) : undefined,
        max_members_per_team: draft.basics.max_members_per_team ? Number(draft.basics.max_members_per_team) : undefined,
        min_members_per_team: draft.basics.min_members_per_team ? Number(draft.basics.min_members_per_team) : undefined,
      }),
    });
    const eventData = eventRes.data as { error?: string; id?: string; slug?: string } | null;
    if (!eventRes.ok || eventData?.error || !eventData?.id) {
      setError(eventData?.error || 'Failed to create event');
      setPublishing(false);
      return;
    }
    const eventId = eventData.id;

    await Promise.all([
      ...draft.schedule
        .filter((s) => s.event.trim())
        .map((s) => fetchApi(`/hackathon-events/events/${eventId}/schedule`, {
          method: 'POST',
          body: JSON.stringify({ day: Number(s.day) || 1, time: s.time, event: s.event }),
        })),
      ...draft.prizes
        .filter((p) => p.description.trim())
        .map((p) => fetchApi(`/hackathon-events/events/${eventId}/prizes`, {
          method: 'POST',
          body: JSON.stringify({ place: p.place ? Number(p.place) : null, amount: Number(p.amount) || 0, description: p.description }),
        })),
      ...draft.criteria
        .filter((c) => c.name.trim())
        .map((c, i) => fetchApi(`/hackathon-judging/events/${eventId}/criteria`, {
          method: 'POST',
          body: JSON.stringify({ name: c.name, weight_pct: Number(c.weight_pct) || 0, sort_order: i }),
        })),
      ...draft.sponsors
        .filter((s) => s.name.trim())
        .map((s) => fetchApi(`/hackathon-events/events/${eventId}/sponsors`, {
          method: 'POST',
          body: JSON.stringify({ name: s.name, logo_url: s.logo_url || undefined, booth_id: s.booth_id || undefined }),
        })),
    ]);

    // Real hackathon_event_status domain (corrected 2026-09-01, Schema
    // Reconciliation §1 in docs/hackathon-service-design.md): this used to
    // send 'OPEN', which hackathon-event-service's real VALID_TRANSITIONS
    // rejects outright for a DRAFT event (only REGISTRATION_OPEN is a valid
    // next state) — every Host Wizard publish was silently failing this
    // call. Publishing means actually opening registration, not just
    // creating the row, since the Events Index's "Live now" strip only
    // lists events past DRAFT.
    const transitionRes = await fetchApi(`/hackathon-events/events/${eventId}/transition`, {
      method: 'POST',
      body: JSON.stringify({ status: 'REGISTRATION_OPEN', reason: 'published via Host Wizard' }),
    });
    const transitionData = transitionRes.data as { error?: string } | null;
    if (!transitionRes.ok || transitionData?.error) {
      // The event and its prizes/schedule/criteria/sponsors were created
      // successfully above — only the publish step failed. Surface that
      // instead of redirecting as if it succeeded (a prior version of this
      // call was never checked at all, so a failed transition here would
      // silently leave the event stuck in DRAFT while the host was sent to
      // its page as though it were live).
      setError(transitionData?.error || 'Event created, but publishing failed. It is still a draft.');
      setPublishing(false);
      return;
    }

    router.push(`/hackathons/${eventData.slug || draft.basics.slug}`);
  };

  const canAdvance = step !== 'Basics' || (draft.basics.name.trim() && draft.basics.slug.trim());

  return (
    <>
      <PageHeader title="Host an event" description="Any bank, fintech, vendor, or independent organiser can host. You set the theme, dates, criteria, and prizes." />
      <div className="flex gap-2" style={{ marginBottom: 'var(--buffr-space-4)' }}>
        {STEPS.map((s, i) => (
          <button
            key={s}
            onClick={() => setStepIndex(i)}
            className={`hq-pill ${i === stepIndex ? 'is-active' : ''}`}
          >
            {i + 1}. {s}
          </button>
        ))}
      </div>

      {step === 'Basics' && <StepBasics value={draft.basics} onChange={(basics) => setDraft((d) => ({ ...d, basics }))} />}
      {step === 'Schedule' && (
        <StepSchedule
          basics={draft.basics}
          onBasicsChange={(basics) => setDraft((d) => ({ ...d, basics }))}
          items={draft.schedule}
          onItemsChange={(schedule) => setDraft((d) => ({ ...d, schedule }))}
        />
      )}
      {step === 'Judging' && <StepJudging items={draft.criteria} onItemsChange={(criteria) => setDraft((d) => ({ ...d, criteria }))} />}
      {step === 'Prizes' && (
        <StepPrizes
          prizes={draft.prizes}
          onPrizesChange={(prizes) => setDraft((d) => ({ ...d, prizes }))}
          sponsors={draft.sponsors}
          onSponsorsChange={(sponsors) => setDraft((d) => ({ ...d, sponsors }))}
        />
      )}
      {step === 'Review' && <StepReview draft={draft} />}

      {error && <p className="hq-error-text">{error}</p>}
      <div className="hq-actions">
        <Button variant="ghost" onClick={() => setStepIndex((i) => Math.max(0, i - 1))} disabled={stepIndex === 0}>
          Back
        </Button>
        {step === 'Review' ? (
          <Button onClick={publish} disabled={publishing}>
            {publishing ? 'Publishing…' : 'Publish event'}
          </Button>
        ) : (
          <Button onClick={() => setStepIndex((i) => Math.min(STEPS.length - 1, i + 1))} disabled={!canAdvance}>
            Next
          </Button>
        )}
      </div>
    </>
  );
}
