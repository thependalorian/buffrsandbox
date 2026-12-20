// Docker orchestration for workspace compute. One internal network per workspace, every object labelled,
// independent steps run in parallel, and teardown removes by label without a stop grace period.
import type Docker from 'dockerode';
import {
  CODE_SERVER_FALLBACK_IMAGE,
  CODE_SERVER_IMAGE,
  IDE_PORT,
  JUPYTER_IMAGE,
  JUPYTER_PORT,
  ROLE_LABEL,
  TTYD_IMAGE,
  TTYD_PORT,
  WORKSPACE_LABEL,
  containerName,
  containerSpec,
  ideOnlyContainerSpec,
  jupyterContainerSpec,
  networkName,
  networkSpec,
  subnetAt,
  subnetSeed,
  ttydSiblingSpec,
  workspaceAccess,
  type ComputeRole,
  type SpecOptions,
  type WorkspaceRef,
} from './compute-spec';

export type ComputeConfig = {
  proxyUrl: string | undefined;
  allowOpenEgress: boolean;
  /** IPv4 pool cut into one /28 per workspace. */
  subnetPool: string;
  /** Container name or id of the egress proxy. Unset: found by its compose service label. */
  proxyContainer: string | undefined;
  /** Container name or id of the ingress. Unset: found by its compose service label. */
  ingressContainer: string | undefined;
};

export type WorkspaceCompute = {
  containerId: string;
  terminalContainerId: string | null;
  notebookContainerId: string | null;
};

/** Where the ingress reaches each app of a workspace, by container name on the workspace network. */
export type AppRoutes = Partial<Record<'ide' | 'terminal' | 'notebook', { host: string; port: number }>>;

type DockerError = Error & { statusCode?: number };
const statusOf = (e: unknown) => (e as DockerError)?.statusCode;
const ignore = (...codes: number[]) => (e: unknown) => {
  if (!codes.includes(statusOf(e) ?? -1)) throw e;
};

/** One check or pull per image per process; concurrent callers share the same promise. */
const imageReady = new Map<string, Promise<void>>();
function ensureImage(client: Docker, reference: string): Promise<void> {
  let ready = imageReady.get(reference);
  if (!ready) {
    ready = (async () => {
      const images = await client.listImages({ filters: JSON.stringify({ reference: [reference] }) });
      if (images.length > 0) return;
      await new Promise<void>((resolve, reject) => {
        client.pull(reference, (err: Error | null, stream: NodeJS.ReadableStream) => {
          if (err) return reject(err);
          client.modem.followProgress(stream, (err2: Error | null) => (err2 ? reject(err2) : resolve()));
        });
      });
    })();
    imageReady.set(reference, ready);
    ready.catch(() => imageReady.delete(reference));
  }
  return ready;
}

/** Test hook: forget cached image checks. */
export function resetImageCache(): void {
  imageReady.clear();
}

/** Create and start; if the cached image vanished from the daemon, re-check it once and retry. */
async function createAndStart(client: Docker, spec: Docker.ContainerCreateOptions): Promise<Docker.Container> {
  let container: Docker.Container;
  try {
    container = await client.createContainer(spec);
  } catch (e) {
    if (statusOf(e) !== 404 || !spec.Image) throw e;
    imageReady.delete(spec.Image);
    await ensureImage(client, spec.Image);
    container = await client.createContainer(spec);
  }
  await container.start();
  return container;
}

async function findByComposeService(client: Docker, explicit: string | undefined, service: string): Promise<string | null> {
  if (explicit) return explicit;
  const list = await client.listContainers({ filters: JSON.stringify({ label: [`com.docker.compose.service=${service}`] }) });
  return list[0]?.Id ?? null;
}

async function attach(network: Docker.Network, container: string, aliases: string[]): Promise<void> {
  await network.connect({ Container: container, EndpointConfig: { Aliases: aliases } }).catch((e) => {
    // Already attached is fine.
    if (statusOf(e) !== 403 && statusOf(e) !== 409 && !/already exists/i.test(String((e as Error)?.message))) throw e;
  });
}

/** Creates the workspace network once (idempotent) and attaches the egress proxy and the ingress to it. */
async function ensureNetwork(client: Docker, ws: WorkspaceRef, cfg: ComputeConfig): Promise<string> {
  const name = networkName(ws.workspaceId);
  const network = client.getNetwork(name);
  const exists = await network.inspect().then(() => true, (e) => (statusOf(e) === 404 ? false : Promise.reject(e)));
  if (!exists) {
    const seed = subnetSeed(ws.workspaceId);
    let created = false;
    for (let attempt = 0; attempt < 16 && !created; attempt++) {
      try {
        await client.createNetwork(networkSpec(ws, subnetAt(cfg.subnetPool, seed + attempt), cfg.allowOpenEgress));
        created = true;
      } catch (e) {
        if (statusOf(e) === 409) created = true; // a concurrent call made it
        else if (!/overlap|pool/i.test(String((e as Error)?.message))) throw e;
      }
    }
    if (!created) throw new Error(`workspace_subnet_exhausted: no free /28 in ${cfg.subnetPool} after 16 tries`);
  }
  const ingressId = await findByComposeService(client, cfg.ingressContainer, 'workspace-ingress-service');
  if (!ingressId) throw new Error('workspace_ingress_container_not_found: set WORKSPACE_INGRESS_CONTAINER or start workspace-ingress-service');
  await attach(network, ingressId, []);
  if (cfg.proxyUrl) {
    const proxyId = await findByComposeService(client, cfg.proxyContainer, 'egress-proxy-service');
    if (!proxyId) throw new Error('egress_proxy_container_not_found: set EGRESS_PROXY_CONTAINER or start egress-proxy-service');
    await attach(network, proxyId, [new URL(cfg.proxyUrl).hostname]);
  }
  return name;
}

/** True when the image ships ttyd beside code-server (the combined image), so no sibling is needed. */
const combinedImage = (image: string) => image !== CODE_SERVER_FALLBACK_IMAGE;

async function startIde(client: Docker, ws: WorkspaceRef, o: SpecOptions, started: string[]) {
  let image = CODE_SERVER_IMAGE;
  try {
    await ensureImage(client, CODE_SERVER_IMAGE);
  } catch {
    await ensureImage(client, CODE_SERVER_FALLBACK_IMAGE);
    image = CODE_SERVER_FALLBACK_IMAGE;
  }
  const ide = await createAndStart(client, combinedImage(image) ? containerSpec(ws, o, image) : ideOnlyContainerSpec(ws, o));
  started.push(ide.id);
  if (combinedImage(image)) return { ide, terminalContainerId: null };
  await ensureImage(client, TTYD_IMAGE);
  const tty = await createAndStart(client, ttydSiblingSpec(ws, o));
  started.push(tty.id);
  return { ide, terminalContainerId: tty.id };
}

/** Jupyter is best effort beside the IDE: the Notebook tab falls back to the ml-sandbox stand-in. */
async function startNotebook(client: Docker, ws: WorkspaceRef, o: SpecOptions, started: string[]) {
  let id: string | null = null;
  try {
    await ensureImage(client, JUPYTER_IMAGE);
    const nb = await createAndStart(client, jupyterContainerSpec(ws, o));
    id = nb.id;
    started.push(nb.id);
    return nb.id;
  } catch {
    if (id) await client.getContainer(id).remove({ force: true }).catch(() => undefined);
    return null;
  }
}

/** Starts the IDE (with its terminal) and the notebook at the same time on the workspace's own network. */
export async function startWorkspaceCompute(client: Docker, ws: WorkspaceRef, cfg: ComputeConfig, sandboxEnv: string[] = []): Promise<WorkspaceCompute> {
  workspaceAccess(ws); // fail before touching Docker when the per-workspace secrets cannot be derived
  const started: string[] = [];
  try {
    const network = await ensureNetwork(client, ws, cfg);
    const o: SpecOptions = { network, proxy: cfg.proxyUrl, allowOpenEgress: cfg.allowOpenEgress, sandboxEnv };
    const [ide, nb] = await Promise.allSettled([startIde(client, ws, o, started), startNotebook(client, ws, o, started)]);
    if (ide.status === 'rejected') throw ide.reason;
    return { containerId: ide.value.ide.id, terminalContainerId: ide.value.terminalContainerId, notebookContainerId: nb.status === 'fulfilled' ? nb.value : null };
  } catch (e) {
    // No orphans: remove whatever this attempt created, by label and by id, and its network.
    await teardownWorkspaceCompute(client, ws.workspaceId, started, { removeNetwork: true }).catch(() => undefined);
    throw e;
  }
}

/** Waits for the editor's Docker healthcheck. Resolves true when healthy, false when unhealthy, gone or out of time. */
export async function waitHealthy(client: Docker, containerId: string, timeoutMs = 120_000, pollMs = 500): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const info = await client.getContainer(containerId).inspect().catch(() => null);
    const health = info?.State?.Health?.Status;
    if (!info || health === 'unhealthy' || info.State?.Running === false) return false;
    if (health === 'healthy') return true;
    await new Promise((r) => setTimeout(r, pollMs));
  }
  return false;
}

async function labelled(client: Docker, workspaceId: string, all: boolean) {
  return client.listContainers({ all, filters: JSON.stringify({ label: [`${WORKSPACE_LABEL}=${workspaceId}`] }) });
}

/** The running apps of a workspace and where the ingress reaches them. The combined IDE image serves the terminal itself. */
export async function workspaceRoutes(client: Docker, workspaceId: string): Promise<AppRoutes> {
  const roles = new Set((await labelled(client, workspaceId, false)).map((c) => c.Labels[ROLE_LABEL] as ComputeRole));
  const routes: AppRoutes = {};
  if (roles.has('ide')) {
    routes.ide = { host: containerName('ide', workspaceId), port: IDE_PORT };
    routes.terminal = { host: containerName(roles.has('ttyd') ? 'ttyd' : 'ide', workspaceId), port: TTYD_PORT };
  }
  if (roles.has('notebook')) routes.notebook = { host: containerName('notebook', workspaceId), port: JUPYTER_PORT };
  return routes;
}

/**
 * Removes every container of the workspace at once with force (SIGKILL, no stop grace period), plus any
 * known ids from before labels existed. With removeNetwork, detaches the proxies and removes the network.
 */
export async function teardownWorkspaceCompute(
  client: Docker,
  workspaceId: string,
  knownIds: (string | null | undefined)[],
  opts: { removeNetwork: boolean },
): Promise<void> {
  const ids = new Set<string>(knownIds.filter((x): x is string => !!x));
  for (const c of await labelled(client, workspaceId, true)) ids.add(c.Id);
  await Promise.all([...ids].map((id) => client.getContainer(id).remove({ force: true }).catch(ignore(404))));
  if (!opts.removeNetwork) return;
  const network = client.getNetwork(networkName(workspaceId));
  const info = await network.inspect().catch((e) => (statusOf(e) === 404 ? null : Promise.reject(e)));
  if (!info) return;
  await Promise.all(Object.keys(info.Containers ?? {}).map((c) => network.disconnect({ Container: c, Force: true }).catch(ignore(404))));
  await network.remove().catch(ignore(404));
}

/** Stops every running container of the workspace in parallel with a one-second grace period. */
export async function pauseWorkspaceCompute(client: Docker, workspaceId: string, knownIds: (string | null | undefined)[]): Promise<void> {
  const ids = new Set<string>(knownIds.filter((x): x is string => !!x));
  for (const c of await labelled(client, workspaceId, false)) ids.add(c.Id);
  // 304 = already stopped.
  await Promise.all([...ids].map((id) => client.getContainer(id).stop({ t: 1 }).catch(ignore(304, 404))));
}

/** Starts the workspace's containers again in parallel. App URLs do not change: the ingress routes by name. */
export async function resumeWorkspaceCompute(client: Docker, workspaceId: string): Promise<{ containerId: string }> {
  const list = await labelled(client, workspaceId, true);
  const ide = list.find((c) => c.Labels[ROLE_LABEL] === 'ide');
  if (!ide) throw new Error('workspace_compute_missing: reprovision the workspace');
  await Promise.all(list.map((c) => client.getContainer(c.Id).start().catch(ignore(304))));
  return { containerId: ide.Id };
}

/** Pulls the workspace images in the background at boot, so the first provision does not wait on a download. */
export function prewarmImages(client: Docker): Promise<void> {
  return Promise.allSettled([CODE_SERVER_IMAGE, JUPYTER_IMAGE].map((ref) => ensureImage(client, ref))).then(() => undefined);
}
