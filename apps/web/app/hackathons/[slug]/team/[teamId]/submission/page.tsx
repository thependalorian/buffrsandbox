'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader, Button, ErrorBanner } from '../../../../../../components/ui';
import { useApi } from '../../../../../../lib/api';
import { useTeam, useSubmissions, SubmissionPreview, VisibilityToggle, SubmissionComments } from '@/features/hackathon';

type Payload = {
  description?: string;
  tech_stack?: string;
  repository_url?: string;
  demo_url?: string;
  live_demo_url?: string;
  additional_notes?: string;
};

// Submission workspace (docs/hackathon-service-design.md §4.6). Real endpoints
// only (apps/hackathon-submission-service/src/main.ts): PUT the upsert
// endpoint for save/submit, POST .../validate for a pre-submit check — no
// screenshots field exists on the real payload contract's checked fields, so
// none is collected here (see the /gallery route's comment for the same gap).
export default function SubmissionWorkspacePage() {
  const { slug, teamId } = useParams<{ slug: string; teamId: string }>();
  const router = useRouter();
  const { fetchApi } = useApi();
  const { team } = useTeam(teamId);
  const { submissions, error: loadError } = useSubmissions(team?.event_id ?? null);
  const existing = submissions.find((s) => s.team_id === teamId) || null;

  const [title, setTitle] = useState('');
  const [payload, setPayload] = useState<Payload>({});
  const [validation, setValidation] = useState<{ passed: boolean; checks: Array<{ name: string; passed: boolean; message?: string }> } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!existing) return;
    setTitle(existing.title);
    setPayload((existing.payload || {}) as Payload);
  }, [existing?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- only re-seed the form when the loaded submission's identity changes

  if (!team) {
    return <p className="hq-text-muted">Loading team…</p>;
  }

  const save = async (status?: 'SUBMITTED') => {
    setSaving(true);
    setSaveError(null);
    const res = await fetchApi(`/hackathon-submissions/events/${team.event_id}/teams/${teamId}/submission`, {
      method: 'PUT',
      body: JSON.stringify({ title, payload, status }),
    });
    const data = res.data as { error?: string; id?: string } | null;
    setSaving(false);
    if (!res.ok || data?.error) {
      setSaveError(data?.error || 'Failed to save submission');
      return null;
    }
    return data?.id ?? null;
  };

  const saveDraft = () => save();

  const validate = async () => {
    const id = existing?.id || (await save());
    if (!id) return;
    const res = await fetchApi(`/hackathon-submissions/submissions/${id}/validate`, { method: 'POST' });
    const data = res.data as { passed?: boolean; checks?: Array<{ name: string; passed: boolean; message?: string }> } | null;
    if (res.ok && data) {
      setValidation({ passed: !!data.passed, checks: data.checks || [] });
    }
  };

  const submitForJudging = async () => {
    await save('SUBMITTED');
    router.push(`/hackathons/${slug}/team/${teamId}`);
  };

  const field = (key: keyof Payload, label: string, placeholder?: string) => (
    <div>
      <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>{label}</label>
      <input
        className="hq-field"
        style={{ width: '100%', marginTop: '0.25rem' }}
        value={payload[key] || ''}
        placeholder={placeholder}
        onChange={(e) => setPayload((p) => ({ ...p, [key]: e.target.value }))}
      />
    </div>
  );

  return (
    <>
      <PageHeader
        title="Submission workspace"
        actions={<Button variant="ghost" onClick={() => router.push(`/hackathons/${slug}/team/${teamId}`)}>← Back to team</Button>}
      />
      {loadError && <ErrorBanner message={loadError} />}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Project title</label>
            <input className="hq-field" style={{ width: '100%', marginTop: '0.25rem' }} value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div>
            <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>One-liner description (min 50 characters to pass screening)</label>
            <textarea
              className="hq-field"
              style={{ width: '100%', marginTop: '0.25rem' }}
              maxLength={500}
              value={payload.description || ''}
              onChange={(e) => setPayload((p) => ({ ...p, description: e.target.value }))}
            />
          </div>
          {field('tech_stack', 'Tech stack (comma-separated)')}
          {field('repository_url', 'GitHub repo URL', 'https://github.com/...')}
          {field('demo_url', 'Demo video URL', 'https://youtube.com/...')}
          {field('live_demo_url', 'Live demo URL (optional)')}
          <div>
            <label className="hq-text-muted" style={{ display: 'block', fontSize: 'var(--buffr-text-sm)' }}>Additional notes</label>
            <textarea
              className="hq-field"
              style={{ width: '100%', marginTop: '0.25rem' }}
              value={payload.additional_notes || ''}
              onChange={(e) => setPayload((p) => ({ ...p, additional_notes: e.target.value }))}
            />
          </div>
          {saveError && <p className="hq-error-text">{saveError}</p>}
          <div className="hq-actions" style={{ borderTop: 'none', paddingTop: 0 }}>
            <Button variant="ghost" onClick={saveDraft} disabled={saving}>Save draft</Button>
            <Button variant="ghost" onClick={validate} disabled={saving}>Validate</Button>
            <Button onClick={submitForJudging} disabled={saving}>Submit for judging</Button>
          </div>
          {validation && (
            <div className="hq-panel" style={{ padding: 'var(--buffr-space-3)' }}>
              <p className="hq-text">{validation.passed ? 'All checks passed.' : 'Some checks failed:'}</p>
              <ul className="hq-list">
                {validation.checks.map((c) => (
                  <li key={c.name} className="hq-list-row">
                    <span className="hq-text-muted">{c.name}</span>
                    <span className={c.passed ? 'hq-text' : 'hq-error-text'}>{c.message || (c.passed ? 'OK' : 'Failed')}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
        <div className="space-y-4">
          {existing && <SubmissionPreview submission={existing} />}
          <VisibilityToggle status={existing?.status || 'DRAFT'} />
          {existing && <SubmissionComments submissionId={existing.id} />}
        </div>
      </div>
    </>
  );
}
