"use client";

import { useCallback, useEffect, useState } from "react";
import { useApi } from "../../lib/api";
import { copy } from "../../lib/copy";
import {
  Button,
  DataTable,
  EmptyState,
  ErrorBanner,
  KpiGrid,
  PageHeader,
  Panel,
  StatusBadge,
} from "../../components/ui";

type Evt = { id?: string; title?: string; slug?: string; status?: string };
type Team = { id?: string; name?: string };
type Submission = {
  id?: string;
  team_id?: string;
  title?: string;
  status?: string;
};

export default function HackathonsPage() {
  const { fetchApi } = useApi();
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [events, setEvents] = useState<Evt[]>([]);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [selectedEvent, setSelectedEvent] = useState("");
  const [teams, setTeams] = useState<Team[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [teamName, setTeamName] = useState("");
  const [submissionTitle, setSubmissionTitle] = useState("");
  const [teamId, setTeamId] = useState("");
  const [leaderboard, setLeaderboard] = useState<unknown>(null);

  const load = useCallback(async () => {
    const r = await fetchApi("/hackathon-events/events");
    if (!r.ok) {
      setError(r.error || copy.gatewayDown);
      setEvents([]);
      return;
    }
    setError(null);
    const data = r.data as { events?: Evt[] };
    setEvents(Array.isArray(data.events) ? data.events : []);
  }, [fetchApi]);

  const loadEventDetail = useCallback(
    async (id: string) => {
      setSelectedEvent(id);
      const [t, s, lb] = await Promise.all([
        fetchApi(`/hackathon-teams/events/${id}/teams`),
        fetchApi(`/hackathon-submissions/events/${id}/submissions`),
        fetchApi(`/hackathon-judging/events/${id}/leaderboard`),
      ]);
      if (t.ok) {
        const td = t.data as { teams?: Team[] };
        setTeams(Array.isArray(td.teams) ? td.teams : []);
      } else setTeams([]);
      if (s.ok) {
        const sd = s.data as { submissions?: Submission[] };
        setSubmissions(Array.isArray(sd.submissions) ? sd.submissions : []);
      } else setSubmissions([]);
      setLeaderboard(lb.ok ? lb.data : null);
    },
    [fetchApi],
  );

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    const r = await fetchApi("/hackathon-events/events", {
      method: "POST",
      body: JSON.stringify({
        title: title || "Sandbox hackathon",
        slug: slug || `hack-${Date.now()}`,
      }),
    });
    if (!r.ok) {
      setError(r.error || "Create failed");
      return;
    }
    setTitle("");
    setSlug("");
    load();
  }

  async function createTeam() {
    if (!selectedEvent) return;
    const r = await fetchApi(
      `/hackathon-teams/events/${selectedEvent}/teams`,
      {
        method: "POST",
        body: JSON.stringify({ name: teamName || "Team Alpha" }),
      },
    );
    if (!r.ok) {
      setError(r.error || "Team create failed");
      return;
    }
    setTeamName("");
    loadEventDetail(selectedEvent);
  }

  async function upsertSubmission() {
    if (!selectedEvent || !teamId) {
      setError("Select event and team id");
      return;
    }
    const r = await fetchApi(
      `/hackathon-submissions/events/${selectedEvent}/teams/${teamId}/submission`,
      {
        method: "PUT",
        body: JSON.stringify({
          title: submissionTitle || "Demo submission",
          payload: { demo: true },
        }),
      },
    );
    if (!r.ok) {
      setError(r.error || "Submission failed");
      return;
    }
    setNote("Submission upserted");
    setSubmissionTitle("");
    loadEventDetail(selectedEvent);
  }

  async function transitionEvent(id: string, status: string) {
    const r = await fetchApi(`/hackathon-events/events/${id}/transition`, {
      method: "POST",
      body: JSON.stringify({ status }),
    });
    if (!r.ok) {
      setError(r.error || "Transition failed");
      return;
    }
    load();
  }

  return (
    <>
      <PageHeader
        title="Hackathons"
        description="hackathon_events, teams, submissions, judging leaderboard."
        actions={
          <Button variant="ghost" onClick={load}>
            Refresh
          </Button>
        }
      />
      {error ? <ErrorBanner message={error} /> : null}
      {note ? <p className="muted">{note}</p> : null}

      <KpiGrid
        items={[
          { label: "Events", value: events.length, hint: "Programme" },
          { label: "Teams", value: teams.length, hint: "Selected event" },
          {
            label: "Submissions",
            value: submissions.length,
            hint: "Selected event",
          },
        ]}
      />

      <Panel title="Create event">
        <div className="form-row cols-2">
          <div className="field">
            <label htmlFor="ht">Title</label>
            <input
              id="ht"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="hs">Slug</label>
            <input
              id="hs"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
        </div>
        <Button onClick={create}>Create</Button>
      </Panel>

      <Panel title="Events">
        {events.length === 0 ? (
          <EmptyState title="No events" />
        ) : (
          <DataTable
            columns={["Title", "Slug", "Status", "Ops"]}
            rows={events.map((e) => [
              e.title || "—",
              e.slug || "—",
              <StatusBadge key={e.id} status={e.status || "DRAFT"} />,
              e.id ? (
                <div key={`ops-${e.id}`} className="page-header-actions">
                  <Button
                    variant="ghost"
                    onClick={() => loadEventDetail(String(e.id))}
                  >
                    Open
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => transitionEvent(String(e.id), "OPEN")}
                  >
                    Open status
                  </Button>
                </div>
              ) : (
                "—"
              ),
            ])}
          />
        )}
      </Panel>

      {selectedEvent ? (
        <>
          <Panel
            title="Teams"
            description={`Event ${selectedEvent} · hackathon_teams`}
          >
            <div className="form-row cols-2">
              <div className="field">
                <label htmlFor="tn">Team name</label>
                <input
                  id="tn"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={createTeam}>Create team</Button>
            <div style={{ marginTop: "1rem" }}>
              {teams.length === 0 ? (
                <EmptyState title="No teams" />
              ) : (
                <DataTable
                  columns={["ID", "Name", "Use"]}
                  rows={teams.map((t) => [
                    t.id || "—",
                    t.name || "—",
                    t.id ? (
                      <Button
                        key={`u-${t.id}`}
                        variant="ghost"
                        onClick={() => setTeamId(String(t.id))}
                      >
                        Select for submission
                      </Button>
                    ) : (
                      "—"
                    ),
                  ])}
                />
              )}
            </div>
          </Panel>

          <Panel title="Submission" description="PUT upsert per team">
            <div className="form-row cols-2">
              <div className="field">
                <label htmlFor="tid">Team id</label>
                <input
                  id="tid"
                  value={teamId}
                  onChange={(e) => setTeamId(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="st">Submission title</label>
                <input
                  id="st"
                  value={submissionTitle}
                  onChange={(e) => setSubmissionTitle(e.target.value)}
                />
              </div>
            </div>
            <Button onClick={upsertSubmission}>Upsert submission</Button>
            <div style={{ marginTop: "1rem" }}>
              {submissions.length === 0 ? (
                <EmptyState title="No submissions" />
              ) : (
                <DataTable
                  columns={["ID", "Team", "Title", "Status"]}
                  rows={submissions.map((s) => [
                    s.id || "—",
                    s.team_id || "—",
                    s.title || "—",
                    <StatusBadge key={s.id} status={s.status || "DRAFT"} />,
                  ])}
                />
              )}
            </div>
          </Panel>

          <Panel title="Leaderboard" description="hackathon-judging">
            <pre
              className="muted"
              style={{ whiteSpace: "pre-wrap", fontSize: "0.8rem" }}
            >
              {leaderboard
                ? JSON.stringify(leaderboard, null, 2)
                : "No leaderboard data"}
            </pre>
          </Panel>
        </>
      ) : null}
    </>
  );
}
