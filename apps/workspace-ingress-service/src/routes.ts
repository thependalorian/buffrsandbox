// Route lookup against workspace-service (the sole writer of workspaces), cached briefly so a page load of
// many assets costs one call, while a suspend or destroy takes effect within the cache window.
import { serviceFetch } from '@buffrsandbox/auth';
import type { WorkspaceRoutes } from './ingress';

const TTL_MS = 5_000;

export function routeLookup(upstream: string, fetcher: typeof serviceFetch = serviceFetch, now = () => Date.now()) {
  const cache = new Map<string, { at: number; value: WorkspaceRoutes | null }>();
  return async (workspaceId: string, orgId: string): Promise<WorkspaceRoutes | null> => {
    const k = `${orgId}/${workspaceId}`;
    const hit = cache.get(k);
    if (hit && now() - hit.at < TTL_MS) return hit.value;
    const r = await fetcher(`${upstream}/internal/orgs/${encodeURIComponent(orgId)}/workspaces/${encodeURIComponent(workspaceId)}/routes`, { headers: { accept: 'application/json' } });
    if (r.status === 404) {
      cache.set(k, { at: now(), value: null });
      return null;
    }
    if (!r.ok) throw new Error(`workspace_service_${r.status}`);
    const body = (await r.json()) as { org_id: string; status: string; routes: WorkspaceRoutes['routes'] };
    const value = { orgId: body.org_id, status: body.status, routes: body.routes ?? {} };
    if (cache.size > 5_000) cache.clear();
    cache.set(k, { at: now(), value });
    return value;
  };
}
