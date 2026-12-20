import { describe, expect, it } from 'vitest';
import { proxyIdentity, workspaceAppCredential } from '@buffrsandbox/auth';
import {
  containerSpec,
  egressEnv,
  ideOnlyContainerSpec,
  jupyterContainerSpec,
  networkSpec,
  runtimeOption,
  ttydSiblingSpec,
  workspaceAccess,
  type SpecOptions,
  type WorkspaceRef,
} from './compute-spec';

const KEY = 'k'.repeat(64);
const ORG = '11111111-1111-4111-8111-111111111111';
const A: WorkspaceRef = { workspaceId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', orgId: ORG, key: KEY };
const B: WorkspaceRef = { workspaceId: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', orgId: ORG, key: KEY };
const O: SpecOptions = { network: 'ws-net-a', proxy: 'http://egress-proxy-service:3051', allowOpenEgress: false, sandboxEnv: ['SANDBOX_API_URL=http://api-gateway:3000', 'SANDBOX_API_KEY=bsk_test'] };
const envValue = (env: string[], name: string) => env.find((e) => e.startsWith(`${name}=`))?.slice(name.length + 1);
const all = () => [containerSpec(A, O), ideOnlyContainerSpec(A, O), ttydSiblingSpec(A, O), jupyterContainerSpec(A, O)];

describe('workspace container isolation', () => {
  it('refuses open egress unless the operator opts in', () => {
    expect(() => egressEnv(A, undefined, false)).toThrow(/egress_proxy_not_configured/);
    expect(egressEnv(A, undefined, true)).toEqual([]);
  });

  it('routes through the proxy with credentials the proxy verifies for this workspace only', () => {
    const proxyUrl = new URL(envValue(egressEnv(A, O.proxy, false), 'HTTPS_PROXY')!);
    const header = 'Basic ' + Buffer.from(`${decodeURIComponent(proxyUrl.username)}:${decodeURIComponent(proxyUrl.password)}`).toString('base64');
    expect(proxyIdentity(header, KEY)).toEqual({ workspaceId: A.workspaceId, orgId: ORG });
  });

  it('refuses to start without the secret key', () => {
    const noKey = { ...A, key: undefined };
    expect(() => workspaceAccess(noKey)).toThrow(/workspace_secret_key_not_configured/);
    expect(() => containerSpec(noKey, O)).toThrow(/workspace_secret_key_not_configured/);
    expect(() => ideOnlyContainerSpec(noKey, O)).toThrow(/workspace_secret_key_not_configured/);
  });

  it('starts the terminal and notebook with the same per-workspace credentials the ingress sends', () => {
    expect(envValue(containerSpec(A, O).Env, 'TTYD_CREDENTIAL')).toBe(`coder:${workspaceAppCredential(KEY, A.workspaceId, ORG, 'terminal').secret}`);
    expect(envValue(jupyterContainerSpec(A, O).Env, 'JUPYTER_TOKEN')).toBe(workspaceAppCredential(KEY, A.workspaceId, ORG, 'notebook').secret);
    expect(envValue(containerSpec(A, O).Env, 'TTYD_CREDENTIAL')).not.toBe(envValue(containerSpec(B, O).Env, 'TTYD_CREDENTIAL'));
    const tty = ttydSiblingSpec(A, O);
    expect(tty.Cmd.slice(0, 1)).toEqual(['ttyd']);
    expect(tty.Cmd).toEqual(expect.arrayContaining(['--credential', '--check-origin']));
  });

  it('runs the stock editor with --auth none, because only the ingress reaches it', () => {
    expect(ideOnlyContainerSpec(A, O).Cmd).toEqual(['--auth', 'none']);
    expect(containerSpec(A, O).Env.some((e) => e.startsWith('PASSWORD='))).toBe(false);
  });

  it('publishes nothing on the host, drops capabilities and carries no platform credentials', () => {
    for (const spec of all()) {
      expect('PortBindings' in spec.HostConfig).toBe(false);
      expect(spec.HostConfig.CapDrop).toEqual(['ALL']);
      expect(spec.HostConfig.SecurityOpt).toContain('no-new-privileges');
      expect(spec.HostConfig.NetworkMode).toBe('ws-net-a');
      expect(JSON.stringify(spec)).not.toMatch(/docker\.sock|DATABASE_URL|SANDBOX_SERVICE_TOKEN|WORKSPACE_SECRET_KEY|AWS_|KUBE/);
      expect(JSON.stringify(spec)).not.toContain(KEY);
      expect('Binds' in spec.HostConfig).toBe(false);
    }
  });

  it('tells every container where the sandbox API is and its own scoped key', () => {
    for (const spec of all()) {
      expect(envValue(spec.Env, 'SANDBOX_API_URL')).toBe('http://api-gateway:3000');
      expect(envValue(spec.Env, 'SANDBOX_API_KEY')).toBe('bsk_test');
    }
  });

  it('gives the editor a healthcheck so READY follows a working app', () => {
    expect(containerSpec(A, O).Healthcheck.Test.join(' ')).toContain('http://127.0.0.1:8080/healthz');
    expect(ideOnlyContainerSpec(A, O).Healthcheck.Retries).toBeGreaterThan(0);
  });

  it('makes the workspace network internal unless open egress was chosen for local development', () => {
    expect(networkSpec(A, '10.213.0.0/28', false).Internal).toBe(true);
    expect(networkSpec(A, '10.213.0.0/28', true).Internal).toBe(false);
  });

  it('uses a VM-backed runtime only when the operator names one', () => {
    expect(runtimeOption('')).toEqual({});
    expect(runtimeOption(undefined)).toEqual({});
    expect(runtimeOption('kata-runtime')).toEqual({ Runtime: 'kata-runtime' });
  });

  it('keeps resource limits on every container', () => {
    for (const spec of all()) {
      expect(spec.HostConfig.Memory).toBeLessThanOrEqual(512 * 1024 * 1024);
      expect(spec.HostConfig.PidsLimit).toBeLessThanOrEqual(256);
    }
  });
});
