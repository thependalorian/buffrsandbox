export interface Event {
  id: string;
  org_id: string;
  slug: string;
  title: string;
  // Real column (challenge_brief on hackathon_events) — corrected 2026-09-01
  // (Schema Reconciliation, Phase 5 audit): this type omitted it entirely,
  // so EventLanding/Hero.tsx was reading `event.metadata?.description`
  // instead, a field createEvent never writes (description goes into this
  // column, not metadata — see hackathon-event-service's createEvent).
  challenge_brief: string | null;
  status: string;
  starts_at: string | null;
  ends_at: string | null;
  max_teams: number | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Team {
  id: string;
  org_id: string;
  event_id: string;
  name: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface Submission {
  id: string;
  org_id: string;
  event_id: string;
  team_id: string;
  title: string;
  status: string;
  payload: Record<string, unknown>;
  submitted_at: string | null;
  screening_results?: {
    passed: boolean;
    checks: Array<{ name: string; passed: boolean; message: string }>;
  };
}

export interface Scorecard {
  id: string;
  org_id: string;
  submission_id: string;
  judge_user_id: string;
  round: string;
  criteria_id: string | null;
  scores: Record<string, unknown>;
  total: number;
  notes: string | null;
  version: number;
  created_at: string;
}

export interface Judge {
  id: string;
  org_id: string;
  event_id: string;
  user_id: string;
  judging_group: string | null;
  assigned_by_user_id: string | null;
  created_at: string;
}

export interface Prize {
  id: string;
  // hackathon-event-service's GET /events/:id/prizes returns a narrower row
  // projection (no org_id/event_id — the event is already the request context) —
  // these stay optional to match the real API rather than the schema's full shape.
  org_id?: string;
  event_id?: string;
  place: number | null;
  amount: string;
  description: string;
}

export interface Sponsor {
  id: string;
  org_id?: string;
  event_id?: string;
  name: string;
  logo_url: string | null;
  booth_id: string | null;
}

export interface ScheduleItem {
  id: string;
  org_id?: string;
  event_id?: string;
  day: number;
  time: string;
  event: string;
}

export interface VenueToken {
  token_id: string;
  event_id: string;
  role: string;
  payload: Record<string, unknown>;
}

export interface Vote {
  id: string;
  submission_id: string;
  voter_id: string;
  created_at: string;
}

export interface LeaderboardEntry {
  rank: number;
  team_id: string;
  team_name: string;
  average_score: number;
  fault_coverage_count: number;
  submission_id: string;
  scores_by_judge: Array<{ judge_id: string; score: number; judge_name: string }>;
}

export interface CoverageGridCell {
  institution: string;
  behavior: string;
  attempted: boolean;
  passed: boolean;
}

export interface CoverageGrid {
  cells: CoverageGridCell[];
}

export interface InteractiveObject {
  id: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AvatarState {
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  room: string;
  avatarPosition: { x: number; y: number };
  nearbyUsers: Array<{ userId: string; position: { x: number; y: number } }>;
}
