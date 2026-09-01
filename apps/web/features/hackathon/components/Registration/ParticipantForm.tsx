'use client';

import { useState } from 'react';

const SKILLS = [
  'JavaScript',
  'Python',
  'Java',
  'C#',
  'Go',
  'Rust',
  'React',
  'Angular',
  'Vue',
  'Node.js',
  'Django',
  'Spring Boot',
  '.NET',
  'AWS',
  'Azure',
  'GCP',
  'Docker',
  'Kubernetes',
  'SQL',
  'NoSQL',
  'API Design',
  'Open Banking',
  'RegTech',
  'Machine Learning',
  'Data Science',
  'UI/UX',
  'Product Management',
  'Compliance',
  'Legal',
];

// Corrected 2026-09-01: this previously POSTed to a fabricated
// /api/v1/hackathon/participants endpoint with no backend behind it —
// hackathon-team-service has no participant-profile table or route at all
// (membership is just hackathon_team_members, created via team creation or
// an accepted join-request, see TeamSelection.tsx). There is nowhere real to
// persist this profile yet, so it's now a local-only step: the answers are
// kept in this component's state and handed to the caller via onComplete
// rather than silently discarded or written to a fake endpoint. Real
// persistence (a participant-profile table/endpoint) is unbuilt follow-up
// work, not hidden here.
export function ParticipantForm({ eventId, onComplete }: { eventId: string; onComplete: () => void }) {
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    organisation: '',
    job_title: '',
    skills: [] as string[],
    used_buffr_before: false,
    excitement: '',
  });
  const toggleSkill = (skill: string) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(skill) ? prev.skills.filter((s) => s !== skill) : [...prev.skills, skill],
    }));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // No network call — see the comment above this component for why.
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(`hq-participant-profile:${eventId}`, JSON.stringify(form));
    }
    onComplete();
  };

  return (
    <form onSubmit={submit} className="space-y-4 max-w-xl">
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Full name</label>
        <input
          className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }}
          value={form.full_name}
          onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
          required
        />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Email</label>
        <input
          type="email"
          className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }}
          value={form.email}
          onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
          required
        />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Phone (optional)</label>
        <input
          className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }}
          value={form.phone}
          onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
        />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Organisation (optional)</label>
        <input
          className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }}
          value={form.organisation}
          onChange={(e) => setForm((p) => ({ ...p, organisation: e.target.value }))}
        />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Job title / role</label>
        <input
          className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }}
          value={form.job_title}
          onChange={(e) => setForm((p) => ({ ...p, job_title: e.target.value }))}
          required
        />
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Skills</label>
        <div className="mt-2 flex flex-wrap gap-2">
          {SKILLS.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => toggleSkill(skill)}
              className={`hq-pill ${form.skills.includes(skill) ? 'is-active' : ''}`}
            >
              {skill}
            </button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          id="used_buffr"
          type="checkbox"
          checked={form.used_buffr_before}
          onChange={(e) => setForm((p) => ({ ...p, used_buffr_before: e.target.checked }))}
        />
        <label htmlFor="used_buffr" className="text-sm">
          Have you used Buffr Sandbox before?
        </label>
      </div>
      <div>
        <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>What excites you most? (200 chars)</label>
        <textarea
          maxLength={200}
          className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }}
          value={form.excitement}
          onChange={(e) => setForm((p) => ({ ...p, excitement: e.target.value }))}
          required
        />
      </div>
      <button type="submit" className="hq-btn-accent">
        Continue
      </button>
    </form>
  );
}
