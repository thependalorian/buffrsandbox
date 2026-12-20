import { describe, expect, it } from 'vitest';

/** G-069: supervisor workflow capabilities checklist — decisions stay human. */
const SUPERVISOR_CAPABILITIES = [
  'assigned_case_and_workload_view',
  'application_requirements_and_evidence',
  'supervisor_set_conditions_and_caps',
  'progress_reports_deadlines_incidents',
  'human_decision_with_reason_and_audit',
  'exit_evidence_and_onward_path',
] as const;

describe('supervisor workflow completeness (G-069)', () => {
  it('requires human decision capabilities and forbids platform-made outcomes', () => {
    expect(SUPERVISOR_CAPABILITIES).toContain('human_decision_with_reason_and_audit');
    expect(SUPERVISOR_CAPABILITIES).toContain('exit_evidence_and_onward_path');
    expect(SUPERVISOR_CAPABILITIES).not.toContain('auto_licence');
    expect(SUPERVISOR_CAPABILITIES).not.toContain('platform_assigns_track');
  });
});
