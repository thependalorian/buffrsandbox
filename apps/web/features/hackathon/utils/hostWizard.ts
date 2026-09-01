// Shared draft shape for the 5-step Host Wizard
// (docs/hackathon-service-design.md §4.2). Real finding while building this:
// POST /events accepts prizes/schedule/judging_groups/sponsors/mentors as
// nested body fields, but the real handler only ever writes them into
// hackathon_events.metadata — the tables every other real read path actually
// queries (hackathon_prizes, hackathon_event_schedule,
// hackathon_judging_criteria) are populated only by their own separate POST
// endpoints. So StepReview's submit does event creation first, then a
// follow-up POST per prize/schedule-item/criterion — not one nested payload
// — otherwise a host's prizes/schedule/criteria would silently vanish into
// unread metadata.
export type WizardBasics = {
  name: string;
  slug: string;
  description: string;
  theme: string;
  start_date: string;
  end_date: string;
  max_teams: string;
  max_members_per_team: string;
  min_members_per_team: string;
};

export type WizardScheduleItem = { day: string; time: string; event: string };
export type WizardCriterion = { name: string; weight_pct: string };
export type WizardPrize = { place: string; amount: string; description: string };
export type WizardSponsor = { name: string; logo_url: string; booth_id: string };

// Mentors are deliberately NOT collected in the wizard: hackathon-team-service's
// real POST events/:id/mentors takes a real `user_id` (see its handler), not a
// free-text name/title the way the design doc's aspirational blueprint payload
// showed — there's no user-search endpoint to back a picker for that at
// event-creation time. Assigning mentors is a real, separate post-creation
// workflow (an existing platform user, added once the event exists), not
// something this wizard can honestly fake with a text field.

export type WizardDraft = {
  basics: WizardBasics;
  schedule: WizardScheduleItem[];
  criteria: WizardCriterion[];
  prizes: WizardPrize[];
  sponsors: WizardSponsor[];
};

export const EMPTY_WIZARD_DRAFT: WizardDraft = {
  basics: {
    name: '',
    slug: '',
    description: '',
    theme: '',
    start_date: '',
    end_date: '',
    max_teams: '',
    max_members_per_team: '',
    min_members_per_team: '',
  },
  schedule: [],
  criteria: [],
  prizes: [],
  sponsors: [],
};

export function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}
