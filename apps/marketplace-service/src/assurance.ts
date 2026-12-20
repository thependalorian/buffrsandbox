/** G-066: declare what was actually checked — never imply pre-integrated or regulator approval. */
export type AssuranceLevel = {
  code: string;
  label: string;
  completed: boolean;
  detail: string | null;
  at: string | null;
};

type Queryable = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: Array<Record<string, unknown>> }>;
};

export async function listingAssuranceLevels(
  pool: Queryable,
  listingId: string,
  orgId: string,
): Promise<AssuranceLevel[]> {
  const listing = await pool.query(
    `SELECT openapi_uri FROM marketplace_listings WHERE id = $1 AND org_id = $2 AND deleted_at IS NULL`,
    [listingId, orgId],
  );
  const openapiUri = listing.rows[0]?.openapi_uri as string | null | undefined;
  const validations = await pool.query(
    `SELECT status, path_count, created_at FROM listing_openapi_validations
     WHERE listing_id = $1 AND org_id = $2 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1`,
    [listingId, orgId],
  );
  const conformance = await pool.query(
    `SELECT status, findings, created_at FROM listing_conformance_results
     WHERE listing_id = $1 AND org_id = $2 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1`,
    [listingId, orgId],
  );
  const scorecards = await pool.query(
    `SELECT id, created_at FROM vendor_scorecards
     WHERE listing_id = $1 AND org_id = $2 AND deleted_at IS NULL ORDER BY created_at DESC LIMIT 1`,
    [listingId, orgId],
  );
  const v = validations.rows[0];
  const c = conformance.rows[0];
  const s = scorecards.rows[0];
  return [
    {
      code: 'specification_referenced',
      label: 'Specification uploaded or referenced',
      completed: Boolean(openapiUri),
      detail: openapiUri || null,
      at: null,
    },
    {
      code: 'specification_structurally_valid',
      label: 'Specification structurally valid',
      completed: v?.status === 'VALID',
      detail: v ? `status=${v.status}; paths=${v.path_count}` : null,
      at: v?.created_at ? String(v.created_at) : null,
    },
    {
      code: 'required_paths_declared',
      label: 'Required paths declared',
      completed: c?.status === 'PASS',
      detail: c ? `status=${c.status}` : null,
      at: c?.created_at ? String(c.created_at) : null,
    },
    {
      code: 'running_endpoint_tested',
      label: 'Running endpoint tested',
      completed: false,
      detail: 'Not automated: test-in-sandbox provisions a workspace only; it does not call a vendor endpoint',
      at: null,
    },
    {
      code: 'human_reviewed_scorecard',
      label: 'Human-reviewed scorecard',
      completed: Boolean(s),
      detail: s ? `scorecard_id=${s.id}` : null,
      at: s?.created_at ? String(s.created_at) : null,
    },
  ];
}
