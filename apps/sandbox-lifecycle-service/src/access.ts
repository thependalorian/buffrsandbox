import { ForbiddenException } from '@nestjs/common';
import { PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';

/**
 * Who may touch a sandbox application.
 *
 * An application belongs to the organisation that created it (and to its applicant organisation).
 * It is also open to the supervisors assigned to it: a REGULATOR organisation whose regulator code
 * (organizations.metadata.regulator_code) matches an assigned `application_regulators` row. The
 * platform operator organisation can see every application and run platform tasks, but it is never
 * a supervisor: the platform does not take regulator decisions.
 *
 * `need` is the least relationship a route accepts:
 *   read       applicant, assigned supervisor or operator
 *   applicant  applicant only (the applicant's own acts: provide evidence, submit, report)
 *   supervisor an assigned supervisor only (a regulator's own act: review, decide, issue)
 *   operator   the platform operator only (case-officer assignment)
 *
 * A caller with no relationship gets `rowCount: 0`, the same answer as a missing application, so the
 * response does not reveal whether an application exists.
 */
export type Need = 'read' | 'applicant' | 'supervisor' | 'operator';
type Queryable = { query: (sql: string, params?: unknown[]) => Promise<{ rows: any[]; rowCount: number | null }> };
export type Authorized = { rows: any[]; rowCount: number; relation: { applicant: boolean; supervisor: boolean; operator: boolean } };

const NONE: Authorized = { rows: [], rowCount: 0, relation: { applicant: false, supervisor: false, operator: false } };

export async function authorizedApplication(pool: Queryable, applicationId: string, callerOrg: string | undefined, need: Need): Promise<Authorized> {
  const org = callerOrg || PLATFORM_OPERATOR_ORG_ID;
  const { rows } = await pool.query(
    `SELECT a.*,
            (a.org_id = $2 OR a.applicant_org_id = $2) AS is_applicant,
            EXISTS (SELECT 1 FROM organizations o
                      JOIN regulators r ON r.code = o.metadata->>'regulator_code' AND r.deleted_at IS NULL
                      JOIN application_regulators ar ON ar.regulator_id = r.id AND ar.application_id = a.id AND ar.deleted_at IS NULL
                     WHERE o.org_id = $2 AND o.org_type = 'REGULATOR' AND o.deleted_at IS NULL
                       AND COALESCE(o.metadata->>'participant_authority', 'false') <> 'true') AS is_supervisor,
            EXISTS (SELECT 1 FROM organizations o WHERE o.org_id = $2 AND o.is_operator AND o.deleted_at IS NULL) AS is_operator
       FROM sandbox_applications a
      WHERE a.id = $1 AND a.deleted_at IS NULL`,
    [applicationId, org],
  );
  if (rows.length === 0) return NONE;
  const { is_applicant: applicant, is_supervisor: supervisor, is_operator: operator, ...app } = rows[0];
  const relation = { applicant: Boolean(applicant), supervisor: Boolean(supervisor), operator: Boolean(operator) };
  const ok =
    need === 'read' ? relation.applicant || relation.supervisor || relation.operator
    : need === 'applicant' ? relation.applicant
    : need === 'supervisor' ? relation.supervisor
    : relation.operator;
  if (!ok) {
    // Someone with a view of the application but not the right to do this: say so. Anyone else: not found.
    if (relation.applicant || relation.supervisor || relation.operator) throw new ForbiddenException({ error: 'not_permitted_for_this_application', need });
    return NONE;
  }
  return { rows: [app], rowCount: 1, relation };
}

/** Load a child record (item, report, certificate) through the application it belongs to. */
export async function authorizedChild(
  pool: Queryable,
  table: 'sandbox_application_items' | 'sandbox_progress_reports' | 'sandbox_exit_certificates',
  childId: string,
  callerOrg: string | undefined,
  need: Need,
): Promise<Authorized> {
  const child = await pool.query(`SELECT * FROM ${table} WHERE id = $1 AND deleted_at IS NULL`, [childId]);
  if (child.rowCount === 0) return NONE;
  const app = await authorizedApplication(pool, child.rows[0].application_id, callerOrg, need);
  if (app.rowCount === 0) return NONE;
  return { rows: [child.rows[0]], rowCount: 1, relation: app.relation };
}

/** True when `callerOrg` is the REGULATOR organisation behind regulator `regulatorId`. */
export async function isSupervisorFor(pool: Queryable, regulatorId: string, callerOrg: string | undefined): Promise<boolean> {
  const { rowCount } = await pool.query(
    `SELECT 1 FROM organizations o JOIN regulators r ON r.code = o.metadata->>'regulator_code' AND r.deleted_at IS NULL
      WHERE o.org_id = $1 AND o.org_type = 'REGULATOR' AND r.id = $2 AND o.deleted_at IS NULL
        AND COALESCE(o.metadata->>'participant_authority', 'false') <> 'true'`,
    [callerOrg || PLATFORM_OPERATOR_ORG_ID, regulatorId],
  );
  return (rowCount ?? 0) > 0;
}
