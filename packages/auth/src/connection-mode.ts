/** DEC-32 connection modes. Simulation is the only code-activated mode.
 * Database type_definition rows are catalogue metadata only. SQL `active`
 * means the row is visible in the catalogue; `metadata.mode_activation` and
 * `metadata.active` document intent. Neither can enable partner_test or
 * authorised_live — this module is the sole runtime activation authority.
 */

export const CONNECTION_MODES = ['simulation', 'partner_test', 'authorised_live'] as const;
export type ConnectionMode = (typeof CONNECTION_MODES)[number];

export type ConnectionStamp = {
  connection_mode: ConnectionMode;
  provider: string;
  real_effect: boolean;
  simulated: boolean;
};

/** Sole runtime-activated mode. Changing a DB row never expands this set. */
export const CODE_ACTIVATED_MODE: ConnectionMode = 'simulation';

/** Expected catalogue policy (0224 + 0225). Consistency checks use this; resolveConnectionMode does not read the database. */
export const CATALOGUE_MODE_POLICY = {
  simulation: { sql_row_active: true, metadata_mode_activation: true },
  partner_test: { sql_row_active: true, metadata_mode_activation: false },
  authorised_live: { sql_row_active: true, metadata_mode_activation: false },
} as const;

/** True when a value is one of the three connection modes (simulation, partner test, authorised live). */
export function isConnectionMode(value: unknown): value is ConnectionMode {
  return typeof value === 'string' && (CONNECTION_MODES as readonly string[]).includes(value);
}

/**
 * Whether catalogue metadata claims a mode is activated.
 * Runtime still refuses any mode other than CODE_ACTIVATED_MODE even when this returns true.
 */
export function metadataClaimsActivation(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== 'object') return false;
  const m = metadata as Record<string, unknown>;
  if (m.mode_activation === true) return true;
  if (m.mode_activation === false) return false;
  return m.active === true;
}

/**
 * Deterministic consistency check for operators and tests.
 * Never used to activate a mode — only to detect catalogue drift.
 */
export function assertConnectionModeCatalogueConsistency(
  rows: ReadonlyArray<{ code: string; active: boolean; metadata: unknown }>,
): { ok: true } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const byCode = new Map(rows.map((r) => [r.code, r]));
  for (const mode of CONNECTION_MODES) {
    const expected = CATALOGUE_MODE_POLICY[mode];
    const row = byCode.get(mode);
    if (!row) {
      errors.push(`missing catalogue row for ${mode}`);
      continue;
    }
    if (row.active !== expected.sql_row_active) {
      errors.push(`${mode}: sql active=${row.active}, expected ${expected.sql_row_active} (catalogue visibility)`);
    }
    const claimed = metadataClaimsActivation(row.metadata);
    if (claimed !== expected.metadata_mode_activation) {
      errors.push(
        `${mode}: metadata claims activation=${claimed}, expected ${expected.metadata_mode_activation}`,
      );
    }
    // Hard rule: non-simulation must never claim activation in catalogue metadata.
    if (mode !== CODE_ACTIVATED_MODE && claimed) {
      errors.push(`${mode}: catalogue must not claim mode activation; code refuses this mode`);
    }
  }
  return errors.length ? { ok: false, errors } : { ok: true };
}

/**
 * Even if catalogue metadata says a mode is active, runtime activation follows code only.
 * Used by tests to prove DB cannot override refusal.
 */
export function wouldActivateFromCatalogueAlone(
  mode: ConnectionMode,
  metadata: unknown,
): boolean {
  // Intentionally ignores metadata for activation decisions.
  void metadata;
  return mode === CODE_ACTIVATED_MODE;
}

/** Server-side selection: unknown or inactive modes fail closed. No database lookup. */
export function resolveConnectionMode(
  requested: string | undefined | null,
  provider = 'buffr-simulation',
): { ok: true; stamp: ConnectionStamp } | { ok: false; error: string; detail: string; requested: string } {
  if (requested === undefined || requested === null) {
    return {
      ok: true,
      stamp: {
        connection_mode: CODE_ACTIVATED_MODE,
        provider,
        real_effect: false,
        simulated: true,
      },
    };
  }
  if (typeof requested !== 'string') {
    return {
      ok: false,
      error: 'connection_mode_unknown',
      detail: `Unknown connection mode. Allowed: ${CONNECTION_MODES.join(', ')}`,
      requested: String(requested),
    };
  }
  const mode = requested.trim();
  if (!mode) {
    return {
      ok: false,
      error: 'connection_mode_unknown',
      detail: `Unknown connection mode. Allowed: ${CONNECTION_MODES.join(', ')}`,
      requested: requested,
    };
  }
  if (!isConnectionMode(mode)) {
    return {
      ok: false,
      error: 'connection_mode_unknown',
      detail: `Unknown connection mode. Allowed: ${CONNECTION_MODES.join(', ')}`,
      requested: mode,
    };
  }
  if (mode !== CODE_ACTIVATED_MODE) {
    return {
      ok: false,
      error: 'connection_mode_unavailable',
      detail: `Mode ${mode} is not activated. Only simulation is available. Partner-test and authorised live need a separate approval package.`,
      requested: mode,
    };
  }
  return {
    ok: true,
    stamp: {
      connection_mode: CODE_ACTIVATED_MODE,
      provider,
      real_effect: false,
      simulated: true,
    },
  };
}

/** The stamp every simulated answer carries: the code-activated mode, the provider, `real_effect: false` and `simulated: true`. */
export function connectionStamp(provider = 'buffr-simulation'): ConnectionStamp {
  return {
    connection_mode: CODE_ACTIVATED_MODE,
    provider,
    real_effect: false,
    simulated: true,
  };
}
