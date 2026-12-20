// Workspace API key renewal. The containers keep the key they started with, so identity extends its expiry in place.
// The logic takes its collaborators as arguments so the schedule, the failure handling and the resume order are testable without Docker.

export type RenewKey = (orgId: string, workspaceId: string) => Promise<number | null>;
export type RunningWorkspace = { id: string; org_id: string };

/** Renews the key of every running workspace. A failure is counted and reported, and the next pass retries it inside the renewal window. */
export async function renewRunningKeys(
  running: RunningWorkspace[],
  renew: RenewKey,
  warn: (message: string, ctx: Record<string, unknown>) => void,
): Promise<{ checked: number; renewed: number; failed: number }> {
  let renewed = 0;
  let failed = 0;
  for (const w of running) {
    const n = await renew(w.org_id, w.id);
    if (n === null) {
      failed += 1;
      warn('workspace key renewal failed', { workspace_id: w.id });
    } else renewed += n;
  }
  return { checked: running.length, renewed, failed };
}

/** Starts the paused containers, then renews the key that may have lapsed meanwhile. Renewal never blocks or undoes the resume. */
export async function resumeThenRenew(resume: () => Promise<unknown>, renew: () => Promise<number | null>): Promise<number | null> {
  await resume();
  return renew().catch(() => null);
}
