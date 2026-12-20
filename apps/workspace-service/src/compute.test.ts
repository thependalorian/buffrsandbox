import { beforeEach, describe, expect, it } from 'vitest';
import type Docker from 'dockerode';
import { ROLE_LABEL, WORKSPACE_LABEL, networkName, subnetAt, subnetSeed, type WorkspaceRef } from './compute-spec';
import {
  pauseWorkspaceCompute,
  resetImageCache,
  resumeWorkspaceCompute,
  startWorkspaceCompute,
  teardownWorkspaceCompute,
  waitHealthy,
  workspaceRoutes,
  type ComputeConfig,
} from './compute';

/**
 * In-memory Docker daemon with the behaviour this module depends on: stop() waits the grace period
 * (10 s default, scaled), a network refuses removal while containers are attached, overlapping subnets
 * are refused, and ports are assigned at start. Latencies are scaled so the suite stays fast.
 */
const SCALE = 0.01; // 10 s of daemon time = 100 ms of test time
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms * SCALE));
type Net = { spec: { Name: string; IPAM: { Config: { Subnet: string }[] }; Options: Record<string, string>; Labels: Record<string, string> }; attached: Map<string, string[]> };
type Ctr = { id: string; spec: Record<string, any>; running: boolean; health: string };

function fakeDocker(opts: { failImage?: string; unhealthy?: boolean } = {}) {
  const images = new Set<string>();
  const containers = new Map<string, Ctr>();
  const networks = new Map<string, Net>();
  const calls = { listImages: 0, stopWithoutT: 0, pulls: 0 };
  const inflight = { start: 0, maxStart: 0, remove: 0, maxRemove: 0 };
  let seq = 0;
  const err = (statusCode: number, message: string) => Object.assign(new Error(message), { statusCode });
  containers.set('proxy', { id: 'proxy', spec: { Labels: { 'com.docker.compose.service': 'egress-proxy-service' } }, running: true, health: 'none' });
  containers.set('ingress', { id: 'ingress', spec: { Labels: { 'com.docker.compose.service': 'workspace-ingress-service' } }, running: true, health: 'none' });

  const container = (id: string) => ({
    id,
    async start() {
      const c = containers.get(id);
      if (!c) throw err(404, 'no such container');
      if (c.running) throw err(304, 'already started');
      inflight.start++; inflight.maxStart = Math.max(inflight.maxStart, inflight.start);
      await sleep(600);
      inflight.start--;
      c.running = true;
      // A container with a healthcheck reports starting, then healthy.
      c.health = c.spec.Healthcheck ? 'starting' : 'none';
      if (c.spec.Healthcheck) setTimeout(() => { if (c.running) c.health = opts.unhealthy ? 'unhealthy' : 'healthy'; }, 1000 * SCALE);
    },
    async inspect() {
      const c = containers.get(id);
      if (!c) throw err(404, 'no such container');
      return { State: { Running: c.running, ...(c.health === 'none' ? {} : { Health: { Status: c.health } }) } };
    },
    async stop(o?: { t?: number }) {
      const c = containers.get(id);
      if (!c) throw err(404, 'no such container');
      if (!c.running) throw err(304, 'not running');
      if (o?.t === undefined) calls.stopWithoutT++;
      await sleep((o?.t ?? 10) * 1000);
      c.running = false;
    },
    async remove() {
      const c = containers.get(id);
      if (!c) throw err(404, 'no such container');
      inflight.remove++; inflight.maxRemove = Math.max(inflight.maxRemove, inflight.remove);
      await sleep(200);
      inflight.remove--;
      containers.delete(id);
      for (const n of networks.values()) n.attached.delete(id);
    },
  });

  const client = {
    modem: { followProgress: (_s: unknown, done: (e: Error | null) => void) => done(null) },
    async listImages(o: { filters: string }) {
      calls.listImages++;
      await sleep(100);
      const ref = JSON.parse(o.filters).reference[0];
      return images.has(ref) ? [{ Id: ref }] : [];
    },
    pull(ref: string, cb: (e: Error | null, s: unknown) => void) {
      calls.pulls++;
      if (ref === opts.failImage) return cb(err(404, 'not found'), null);
      images.add(ref);
      cb(null, {});
    },
    async createContainer(spec: Record<string, any>) {
      await sleep(300);
      if (!images.has(spec.Image)) throw err(404, 'no such image');
      const id = `c${++seq}`;
      containers.set(id, { id, spec, running: false, health: 'none' });
      networks.get(spec.HostConfig.NetworkMode)?.attached.set(id, []);
      return container(id);
    },
    getContainer: (id: string) => container(id),
    async listContainers(o: { all?: boolean; filters: string }) {
      const wanted: string[] = JSON.parse(o.filters).label ?? [];
      return [...containers.values()]
        .filter((c) => o.all || c.running)
        .filter((c) => wanted.every((w) => { const [k, v] = w.split('='); return c.spec.Labels?.[k!] === v; }))
        .map((c) => ({ Id: c.id, Labels: c.spec.Labels ?? {} }));
    },
    async createNetwork(spec: Net['spec']) {
      await sleep(150);
      if (networks.has(spec.Name)) throw err(409, 'exists');
      const subnet = spec.IPAM.Config[0]!.Subnet;
      if ([...networks.values()].some((n) => n.spec.IPAM.Config[0]!.Subnet === subnet)) throw err(403, 'Pool overlaps with other one on this address space');
      networks.set(spec.Name, { spec, attached: new Map() });
    },
    getNetwork: (name: string) => ({
      async inspect() {
        const n = networks.get(name);
        if (!n) throw err(404, 'no such network');
        return { Containers: Object.fromEntries([...n.attached.keys()].map((k) => [k, {}])) };
      },
      async connect(o: { Container: string; EndpointConfig: { Aliases: string[] } }) {
        const n = networks.get(name);
        if (!n) throw err(404, 'no such network');
        if (n.attached.has(o.Container)) throw err(403, 'endpoint already exists in network');
        n.attached.set(o.Container, o.EndpointConfig.Aliases);
      },
      async disconnect(o: { Container: string }) {
        networks.get(name)?.attached.delete(o.Container);
      },
      async remove() {
        const n = networks.get(name);
        if (!n) throw err(404, 'no such network');
        if (n.attached.size) throw err(403, 'network has active endpoints');
        networks.delete(name);
      },
    }),
  };
  return { client: client as unknown as Docker, containers, networks, calls, inflight, images };
}

const KEY = 'k'.repeat(64);
const ORG = '11111111-1111-4111-8111-111111111111';
const ws = (n: number): WorkspaceRef => ({ workspaceId: `${String(n).padStart(8, '0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`, orgId: ORG, key: KEY });
const CFG: ComputeConfig = { proxyUrl: 'http://egress-proxy-service:3051', allowOpenEgress: false, subnetPool: '10.213.0.0/16', proxyContainer: undefined, ingressContainer: undefined };
const ofWorkspace = (d: ReturnType<typeof fakeDocker>, id: string) => [...d.containers.values()].filter((c) => c.spec.Labels?.[WORKSPACE_LABEL] === id);

beforeEach(() => resetImageCache());

describe('subnet allocation', () => {
  it('cuts the pool into /28 blocks and wraps inside it', () => {
    expect(subnetAt('10.213.0.0/16', 0)).toBe('10.213.0.0/28');
    expect(subnetAt('10.213.0.0/16', 1)).toBe('10.213.0.16/28');
    expect(subnetAt('10.213.0.0/16', 4096)).toBe('10.213.0.0/28');
    expect(subnetAt('10.213.0.0/16', 4095)).toBe('10.213.255.240/28');
    expect(() => subnetAt('nonsense', 0)).toThrow(/workspace_subnet_pool_invalid/);
  });
});

describe('workspace compute on Docker', () => {
  it('puts each workspace on its own internal network with the egress proxy (by name) and the ingress attached', async () => {
    const d = fakeDocker();
    await startWorkspaceCompute(d.client, ws(1), CFG);
    const net = d.networks.get(networkName(ws(1).workspaceId))!;
    expect((net.spec as unknown as { Internal: boolean }).Internal).toBe(true);
    expect(net.attached.get('proxy')).toEqual(['egress-proxy-service']);
    expect(net.attached.has('ingress')).toBe(true);
    const mine = ofWorkspace(d, ws(1).workspaceId);
    expect(mine.map((c) => c.spec.Labels[ROLE_LABEL]).sort()).toEqual(['ide', 'notebook']);
    expect(mine.every((c) => c.spec.HostConfig.NetworkMode === networkName(ws(1).workspaceId))).toBe(true);
  });

  it('makes the network a normal bridge only when the operator opts into open egress', async () => {
    const d = fakeDocker();
    await startWorkspaceCompute(d.client, ws(1), { ...CFG, proxyUrl: undefined, allowOpenEgress: true });
    expect((d.networks.get(networkName(ws(1).workspaceId))!.spec as unknown as { Internal: boolean }).Internal).toBe(false);
  });

  it('refuses to start without the ingress, because nobody could reach the apps', async () => {
    const d = fakeDocker();
    d.containers.delete('ingress');
    await expect(startWorkspaceCompute(d.client, ws(9), CFG)).rejects.toThrow(/workspace_ingress_container_not_found/);
    expect(d.networks.size).toBe(0);
  });

  it('passes the sandbox API settings to the containers', async () => {
    const d = fakeDocker();
    await startWorkspaceCompute(d.client, ws(40), CFG, ['SANDBOX_API_URL=http://api-gateway:3000']);
    expect(ofWorkspace(d, ws(40).workspaceId).every((c) => c.spec.Env.includes('SANDBOX_API_URL=http://api-gateway:3000'))).toBe(true);
  });

  it('waits for the editor healthcheck, and reports an unhealthy editor', async () => {
    const d = fakeDocker();
    const r = await startWorkspaceCompute(d.client, ws(41), CFG);
    expect(await waitHealthy(d.client, r.containerId, 5_000, 5)).toBe(true);
    const bad = fakeDocker({ unhealthy: true });
    const r2 = await startWorkspaceCompute(bad.client, ws(42), CFG);
    expect(await waitHealthy(bad.client, r2.containerId, 5_000, 5)).toBe(false);
    expect(await waitHealthy(d.client, 'missing', 5_000, 5)).toBe(false);
  });

  it('reports routes by container name, with the terminal served by the combined editor image', async () => {
    const d = fakeDocker();
    await startWorkspaceCompute(d.client, ws(43), CFG);
    const id = ws(43).workspaceId;
    expect(await workspaceRoutes(d.client, id)).toEqual({
      ide: { host: `ws-code-server-${id}`, port: 8080 },
      terminal: { host: `ws-code-server-${id}`, port: 7681 },
      notebook: { host: `ws-jupyter-${id}`, port: 8888 },
    });
    await pauseWorkspaceCompute(d.client, id, []);
    expect(await workspaceRoutes(d.client, id)).toEqual({});
  });

  it('gives two workspaces separate networks and moves past an overlapping subnet', async () => {
    const d = fakeDocker();
    // Same seed for both: the second must retry onto the next /28.
    const a = ws(5);
    const b = { ...ws(5), workspaceId: `${a.workspaceId.slice(0, 8)}-bbbb-4bbb-8bbb-bbbbbbbbbbbb` };
    expect(subnetSeed(a.workspaceId)).toBe(subnetSeed(b.workspaceId));
    await Promise.all([startWorkspaceCompute(d.client, a, CFG), startWorkspaceCompute(d.client, b, CFG)]);
    const subnets = [...d.networks.values()].map((n) => n.spec.IPAM.Config[0]!.Subnet);
    expect(new Set(subnets).size).toBe(subnets.length);
    expect(d.networks.size).toBe(2);
  });

  it('refuses to start when the proxy is configured but not running, and leaves nothing behind', async () => {
    const d = fakeDocker();
    d.containers.delete('proxy');
    await expect(startWorkspaceCompute(d.client, ws(2), CFG)).rejects.toThrow(/egress_proxy_container_not_found/);
    expect(ofWorkspace(d, ws(2).workspaceId)).toHaveLength(0);
    expect(d.networks.size).toBe(0);
  });

  it('starts the IDE and the notebook at the same time', async () => {
    const d = fakeDocker();
    await startWorkspaceCompute(d.client, ws(3), CFG);
    expect(d.inflight.maxStart).toBeGreaterThanOrEqual(2);
  });

  it('checks each image once per process, not once per provision', async () => {
    const d = fakeDocker();
    for (let i = 10; i < 15; i++) await startWorkspaceCompute(d.client, ws(i), CFG);
    expect(d.calls.listImages).toBe(2); // IDE and notebook images, once each
  });

  it('re-checks an image the daemon lost after it was cached', async () => {
    const d = fakeDocker();
    await startWorkspaceCompute(d.client, ws(20), CFG);
    d.images.clear();
    const r = await startWorkspaceCompute(d.client, ws(21), CFG);
    expect(r.containerId).toBeTruthy();
  });

  it('tears down with force in parallel, never waits a stop grace period, and removes the network', async () => {
    const d = fakeDocker();
    const r = await startWorkspaceCompute(d.client, ws(4), CFG);
    await teardownWorkspaceCompute(d.client, ws(4).workspaceId, [r.containerId, r.notebookContainerId], { removeNetwork: true });
    expect(d.calls.stopWithoutT).toBe(0);
    expect(d.inflight.maxRemove).toBeGreaterThanOrEqual(2);
    expect(ofWorkspace(d, ws(4).workspaceId)).toHaveLength(0);
    expect(d.networks.has(networkName(ws(4).workspaceId))).toBe(false);
    expect(d.containers.has('proxy')).toBe(true);
    expect(d.containers.has('ingress')).toBe(true);
  });

  it('pauses with a short grace period and resumes every container', async () => {
    const d = fakeDocker();
    const r = await startWorkspaceCompute(d.client, ws(6), CFG);
    await pauseWorkspaceCompute(d.client, ws(6).workspaceId, [r.containerId]);
    expect(ofWorkspace(d, ws(6).workspaceId).every((c) => !c.running)).toBe(true);
    expect(d.calls.stopWithoutT).toBe(0);
    expect((await resumeWorkspaceCompute(d.client, ws(6).workspaceId)).containerId).toBe(r.containerId);
    expect(ofWorkspace(d, ws(6).workspaceId).every((c) => c.running)).toBe(true);
  });

  it('is at least 10x faster than the previous sequential stop-then-remove teardown (daemon model)', async () => {
    const d = fakeDocker();
    const a = await startWorkspaceCompute(d.client, ws(7), CFG);
    const b = await startWorkspaceCompute(d.client, ws(8), CFG);
    // The previous code: for each container in turn, stop() with the default grace period, then remove.
    const legacyStart = performance.now();
    for (const id of [a.notebookContainerId, a.containerId]) {
      if (!id) continue;
      const c = d.client.getContainer(id);
      await c.stop().catch(() => undefined);
      await c.remove({ force: true });
    }
    const legacy = performance.now() - legacyStart;
    const nowStart = performance.now();
    await teardownWorkspaceCompute(d.client, ws(8).workspaceId, [b.containerId, b.notebookContainerId], { removeNetwork: false });
    const now = performance.now() - nowStart;
    expect(legacy / now).toBeGreaterThanOrEqual(10);
  });
});
