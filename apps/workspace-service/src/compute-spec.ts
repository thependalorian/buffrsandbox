// Pure builders for per-workspace container and network specs (unit-tested isolation invariants).
import { proxyUser, workspaceAppCredential, workspaceSecret, TERMINAL_USER } from '@buffrsandbox/auth';

/** Combined IDE+ttyd image when built locally; override with WORKSPACE_IDE_IMAGE. */
// -r3: the entrypoint runs code-server with --auth none (the ingress authenticates) and requires TTYD_CREDENTIAL.
// The tag moves with each entrypoint change so a stale image is never used.
export const CODE_SERVER_IMAGE = process.env.WORKSPACE_IDE_IMAGE || 'buffrsandbox/workspace-ide:4.136.2-r3';
/** Fallback when the combined image is missing (IDE only). */
export const CODE_SERVER_FALLBACK_IMAGE = 'codercom/code-server:4.136.2';
/** Sibling ttyd when the IDE image has no 7681 (fallback path). */
export const TTYD_IMAGE = process.env.WORKSPACE_TTYD_IMAGE || 'tsl0922/ttyd:1.7.7';
/** JupyterLab stack — quay only; dated tag older than the 7-day cool-down, verified on quay 2026-11-09. */
export const JUPYTER_IMAGE = process.env.WORKSPACE_JUPYTER_IMAGE || 'quay.io/jupyter/base-notebook:2026-10-11';

export const IDE_PORT = 8080;
export const TTYD_PORT = 7681;
export const JUPYTER_PORT = 8888;

/** Every container and network of a workspace carries this label, so teardown finds all of them by one query. */
export const WORKSPACE_LABEL = 'buffrsandbox.workspace';
export const ROLE_LABEL = 'buffrsandbox.role';
export type ComputeRole = 'ide' | 'ttyd' | 'notebook';
const labels = (ws: { workspaceId: string; orgId: string }, role: ComputeRole) => ({ [WORKSPACE_LABEL]: ws.workspaceId, [ROLE_LABEL]: role, 'buffrsandbox.org': ws.orgId });

/** Container names, which Docker's embedded DNS resolves on the workspace network for the ingress. */
export const containerName = (role: ComputeRole, workspaceId: string) =>
  role === 'ide' ? `ws-code-server-${workspaceId}` : role === 'ttyd' ? `ws-ttyd-${workspaceId}` : `ws-jupyter-${workspaceId}`;

/** The network that holds one workspace's containers and nothing of any other workspace. */
export function networkName(workspaceId: string): string {
  return `ws-net-${workspaceId}`;
}

/** The index-th /28 inside an IPv4 pool such as 10.213.0.0/16. A /28 holds the workspace containers and the two proxies. */
export function subnetAt(pool: string, index: number): string {
  const [base, bits] = pool.split('/');
  const prefix = Number(bits);
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(base ?? '') || !(prefix >= 8 && prefix <= 28)) throw new Error(`workspace_subnet_pool_invalid: ${pool}`);
  const start = base!.split('.').reduce((n, o) => n * 256 + Number(o), 0);
  const blocks = 2 ** (28 - prefix);
  const addr = start + (((index % blocks) + blocks) % blocks) * 16;
  return `${[24, 16, 8, 0].map((shift) => Math.floor(addr / 2 ** shift) % 256).join('.')}/28`;
}

/** Where a workspace's subnet search starts: spread by the id so concurrent provisions rarely collide. */
export function subnetSeed(workspaceId: string): number {
  return parseInt(workspaceId.replace(/-/g, '').slice(0, 8), 16) || 0;
}

/**
 * Network for one workspace. Internal: Docker gives it no gateway, so nothing inside has a route to the host
 * or the internet, and no port is published. Two dual-homed containers join it: the egress proxy (the only
 * way out, allow-list enforced) and the ingress (the only way in, session enforced). Open egress, for local
 * development only, makes it a normal bridge.
 */
export function networkSpec(ws: { workspaceId: string; orgId: string }, subnet: string, allowOpenEgress: boolean) {
  return {
    Name: networkName(ws.workspaceId),
    Driver: 'bridge',
    CheckDuplicate: true,
    Internal: !allowOpenEgress,
    Labels: { [WORKSPACE_LABEL]: ws.workspaceId, 'buffrsandbox.org': ws.orgId },
    IPAM: { Config: [{ Subnet: subnet }] },
  };
}

/** One workspace, its org and the key its secrets derive from. */
export type WorkspaceRef = { workspaceId: string; orgId: string; key: string | undefined };

/** Credentials the containers are started with. Each workspace has its own; the ingress adds them to requests. */
export function workspaceAccess(ws: WorkspaceRef): { terminalCredential: string; notebookToken: string } {
  if (!ws.key) throw new Error('workspace_secret_key_not_configured: refusing to start a workspace without its own credentials (set WORKSPACE_SECRET_KEY)');
  return {
    terminalCredential: `${TERMINAL_USER}:${workspaceAppCredential(ws.key, ws.workspaceId, ws.orgId, 'terminal').secret}`,
    notebookToken: workspaceAppCredential(ws.key, ws.workspaceId, ws.orgId, 'notebook').secret!,
  };
}

/**
 * Optional OCI runtime for workspace containers. Docker itself only makes containers that share the host
 * kernel (runc). Naming a VM-backed runtime registered in the daemon (kata-runtime, or gVisor runsc) gives
 * each workspace its own guest kernel or user-space kernel. Unset keeps the daemon default.
 */
export function runtimeOption(runtime = process.env.WORKSPACE_DOCKER_RUNTIME): { Runtime?: string } {
  return runtime ? { Runtime: runtime } : {};
}

/** Proxy variables for one workspace. Without a proxy the container would have open egress, so refuse unless the operator opted in. */
export function egressEnv(ws: WorkspaceRef, proxy: string | undefined, allowOpenEgress: boolean): string[] {
  if (!proxy) {
    if (allowOpenEgress) return [];
    throw new Error('egress_proxy_not_configured: refusing to start a workspace with open egress (set EGRESS_PROXY_URL, or WORKSPACE_ALLOW_OPEN_EGRESS=1 for local development)');
  }
  if (!ws.key) throw new Error('workspace_secret_key_not_configured: the egress proxy refuses a workspace without its derived secret (set WORKSPACE_SECRET_KEY)');
  const u = new URL(proxy);
  const url = `${u.protocol}//${proxyUser(ws.workspaceId, ws.orgId)}:${workspaceSecret(ws.key, ws.workspaceId, ws.orgId, 'egress')}@${u.host}`;
  return [`HTTP_PROXY=${url}`, `HTTPS_PROXY=${url}`, `http_proxy=${url}`, `https_proxy=${url}`, 'NO_PROXY=localhost,127.0.0.1', 'no_proxy=localhost,127.0.0.1'];
}

/** How a workspace's containers are wired: its network, its egress, and what it is told about the sandbox API. */
export type SpecOptions = {
  network: string;
  proxy: string | undefined;
  allowOpenEgress: boolean;
  /** SANDBOX_API_URL and, when issued, SANDBOX_API_KEY (scoped to this workspace). */
  sandboxEnv: string[];
};

const hardened = (memoryMb: number, nanoCpus: number, pids: number, network: string) => ({
  ...runtimeOption(),
  Memory: memoryMb * 1024 * 1024,
  NanoCpus: nanoCpus,
  PidsLimit: pids,
  CapDrop: ['ALL'],
  SecurityOpt: ['no-new-privileges'],
  // Nothing is published on the host. The ingress reaches the app on the workspace network.
  NetworkMode: network,
});

/** Docker healthcheck on the editor: READY follows this, not a button. code-server answers /healthz. */
const ideHealthcheck = {
  Test: ['CMD-SHELL', `curl -fsS http://127.0.0.1:${IDE_PORT}/healthz >/dev/null || exit 1`],
  Interval: 2_000_000_000,
  Timeout: 2_000_000_000,
  StartPeriod: 2_000_000_000,
  Retries: 60,
};

export function containerSpec(ws: WorkspaceRef, o: SpecOptions, image = CODE_SERVER_IMAGE) {
  const access = workspaceAccess(ws);
  return {
    Image: image,
    name: containerName('ide', ws.workspaceId),
    // Only this workspace's own terminal credential, proxy variables and scoped API settings: no platform credentials, no mounts.
    Env: [`TTYD_CREDENTIAL=${access.terminalCredential}`, ...egressEnv(ws, o.proxy, o.allowOpenEgress), ...o.sandboxEnv],
    Labels: labels(ws, 'ide'),
    Healthcheck: ideHealthcheck,
    HostConfig: hardened(512, 500_000_000, 256, o.network),
    ExposedPorts: { [`${IDE_PORT}/tcp`]: {}, [`${TTYD_PORT}/tcp`]: {} },
  };
}

/** Fallback IDE-only spec (stock code-server has no ttyd). Its entrypoint appends these arguments to code-server. */
export function ideOnlyContainerSpec(ws: WorkspaceRef, o: SpecOptions) {
  workspaceAccess(ws);
  return {
    Image: CODE_SERVER_FALLBACK_IMAGE,
    name: containerName('ide', ws.workspaceId),
    Cmd: ['--auth', 'none'],
    Env: [...egressEnv(ws, o.proxy, o.allowOpenEgress), ...o.sandboxEnv],
    Labels: labels(ws, 'ide'),
    Healthcheck: ideHealthcheck,
    HostConfig: hardened(512, 500_000_000, 256, o.network),
    ExposedPorts: { [`${IDE_PORT}/tcp`]: {} },
  };
}

export function ttydSiblingSpec(ws: WorkspaceRef, o: SpecOptions) {
  const access = workspaceAccess(ws);
  return {
    Image: TTYD_IMAGE,
    name: containerName('ttyd', ws.workspaceId),
    // The image entrypoint is tini, so Cmd starts ttyd itself. Basic auth: only the ingress holds the credential.
    Cmd: ['ttyd', '--port', String(TTYD_PORT), '--writable', '--check-origin', '--credential', access.terminalCredential, 'bash'],
    Env: [...egressEnv(ws, o.proxy, o.allowOpenEgress), ...o.sandboxEnv],
    Labels: labels(ws, 'ttyd'),
    HostConfig: hardened(128, 100_000_000, 64, o.network),
    ExposedPorts: { [`${TTYD_PORT}/tcp`]: {} },
  };
}

export function jupyterContainerSpec(ws: WorkspaceRef, o: SpecOptions) {
  return {
    Image: JUPYTER_IMAGE,
    name: containerName('notebook', ws.workspaceId),
    Env: [`JUPYTER_TOKEN=${workspaceAccess(ws).notebookToken}`, 'DOCKER_STACKS_JUPYTER_CMD=lab', ...egressEnv(ws, o.proxy, o.allowOpenEgress), ...o.sandboxEnv],
    Labels: labels(ws, 'notebook'),
    HostConfig: hardened(512, 500_000_000, 256, o.network),
    ExposedPorts: { [`${JUPYTER_PORT}/tcp`]: {} },
  };
}
