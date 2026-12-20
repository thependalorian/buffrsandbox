import { createHash, randomUUID } from 'node:crypto';
import type { Pool } from 'pg';

/**
 * Per-workspace synthetic datasets (G-060): reset a workspace to its seed, or dispose of its dataset state when the workspace is destroyed.
 * This service is the only writer of synthetic_parties and workspace_dataset_state. workspace-service asks for a reset or a disposal over HTTP
 * (service token) after it has checked that the workspace belongs to the organisation. Other workspaces and the organisation-wide seed rows are untouched.
 */
export type DatasetState = { slug: string; seed_fingerprint: string; reset_count: number; row_count: number };

/** Rotates the fingerprints of one workspace and re-seeds its workspace-scoped persons. Returns the new state of each catalogue dataset. */
export async function resetWorkspaceDatasets(pool: Pool, orgId: string, workspaceId: string): Promise<DatasetState[]> {
  await pool.query(
    `UPDATE synthetic_parties SET deleted_at = now()
     WHERE org_id = $1 AND deleted_at IS NULL AND metadata->>'workspace_id' = $2`,
    [orgId, workspaceId],
  );
  const seededPeople = [
    { name: `Workspace person A (${workspaceId.slice(0, 8)})`, ref: `ws-${workspaceId}-a` },
    { name: `Workspace person B (${workspaceId.slice(0, 8)})`, ref: `ws-${workspaceId}-b` },
  ];
  for (const person of seededPeople) {
    await pool.query(
      `INSERT INTO synthetic_parties
         (id, org_id, party_type_code, institution_code, external_ref, display_name, metadata)
       VALUES ($1, $2, 'PERSON', 'FNB', $3, $4, $5::jsonb)`,
      [randomUUID(), orgId, person.ref, person.name, JSON.stringify({ workspace_id: workspaceId, seed: true })],
    );
  }
  const catalogue = await pool.query(
    `SELECT code, metadata->>'version' AS version FROM type_definition WHERE domain = 'dataset_catalogue' AND active = true`,
  );
  const state: DatasetState[] = [];
  for (const row of catalogue.rows) {
    const fp = createHash('sha256').update(`${workspaceId}:${row.code}:${Date.now()}:${randomUUID()}`).digest('hex').slice(0, 32);
    const version = row.version || '1.0.0';
    const rowCount = row.code === 'synthetic_customers' ? seededPeople.length : 0;
    const existing = await pool.query(
      `SELECT id, reset_count FROM workspace_dataset_state
       WHERE org_id = $1 AND workspace_id = $2 AND dataset_slug = $3 AND deleted_at IS NULL`,
      [orgId, workspaceId, row.code],
    );
    if (existing.rowCount) {
      const nextCount = Number(existing.rows[0].reset_count) + 1;
      await pool.query(
        `UPDATE workspace_dataset_state
         SET seed_fingerprint = $1, seed_version = $2, reset_count = $3, row_count = $4, last_reset_at = now(), updated_at = now()
         WHERE id = $5 AND org_id = $6`,
        [fp, version, nextCount, rowCount, existing.rows[0].id, orgId],
      );
      state.push({ slug: row.code, seed_fingerprint: fp, reset_count: nextCount, row_count: rowCount });
    } else {
      await pool.query(
        `INSERT INTO workspace_dataset_state
           (id, org_id, workspace_id, dataset_slug, seed_version, seed_fingerprint, row_count, reset_count, last_reset_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 1, now(), now())`,
        [randomUUID(), orgId, workspaceId, row.code, version, fp, rowCount],
      );
      state.push({ slug: row.code, seed_fingerprint: fp, reset_count: 1, row_count: rowCount });
    }
  }
  return state;
}

/** Soft-deletes the dataset state of one workspace. Returns how many rows were disposed. */
export async function disposeWorkspaceDatasets(pool: Pool, orgId: string, workspaceId: string): Promise<number> {
  const { rowCount } = await pool.query(
    `UPDATE workspace_dataset_state SET deleted_at = now(), updated_at = now()
     WHERE workspace_id = $1 AND org_id = $2 AND deleted_at IS NULL`,
    [workspaceId, orgId],
  );
  return rowCount ?? 0;
}
