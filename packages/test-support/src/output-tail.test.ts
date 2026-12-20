import { randomBytes } from 'node:crypto';
import { PassThrough } from 'node:stream';
import { spawn } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { OutputTail } from './output-tail';
import { waitForService } from './wait-for-service';

describe('child output tail in start failures', () => {
  it('an early exit error carries the redacted tail of the child output', async () => {
    const secret = `tok-${randomBytes(8).toString('hex')}`; // generated, so no credential-shaped literal is committed
    const tail = new OutputTail({ SANDBOX_SERVICE_TOKEN: secret, PORT: '1' });
    const child = spawn(process.execPath, ['-e', `console.log('boot line'); console.error('boom ${secret}'); process.exit(3)`], { stdio: ['ignore', 'pipe', 'pipe'] });
    tail.attach(child.stdout, child.stderr);
    await new Promise((r) => child.once('close', r));
    const err = await waitForService('fake-service', 'http://127.0.0.1:9/health', {
      timeoutMs: 1000,
      exited: () => (child.exitCode !== null ? `exit code ${child.exitCode}` : null),
      tail: () => tail.text(),
    }).then(() => null, (e: Error) => e);
    expect(err?.message).toContain('exit code 3');
    expect(err?.message).toContain('boot line');
    expect(err?.message).toContain('boom [redacted]');
    expect(err?.message).not.toContain(secret);
  });

  it('keeps only the last 200 lines', () => {
    const tail = new OutputTail({});
    const stream = new PassThrough();
    tail.attach(stream);
    stream.write(Array.from({ length: 250 }, (_, i) => `l${i}`).join('\n') + '\n');
    const lines = tail.text().split('\n');
    expect(lines).toHaveLength(200);
    expect(lines[0]).toBe('l50');
  });
});
