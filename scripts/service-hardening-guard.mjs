#!/usr/bin/env node
// Every Nest service must call hardenService (database-backed) or hardenEdgeService (no database): request id,
// readiness and graceful shutdown. No code outside packages/db may build its own pool, because pool size and
// timeouts are set in one place.
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const problems = [];
let services = 0;
for (const d of readdirSync('apps')) {
  const main = join('apps', d, 'src', 'main.ts');
  if (!existsSync(main)) continue;
  const src = readFileSync(main, 'utf8');
  if (!src.includes('NestFactory.create')) continue;
  services++;
  if (!/\bharden(Edge)?Service\(app[,)]/.test(src)) problems.push(`${main}: missing hardenService(app) or hardenEdgeService(app)`);
}
function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    if (['node_modules', 'dist', 'build', '.next', 'coverage', 'out'].includes(e)) continue;
    const p = join(dir, e);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx|mjs)$/.test(e) && !/\.test\./.test(e)) out.push(p);
  }
  return out;
}
for (const f of [...walk('apps'), ...walk('packages')]) {
  if (f.startsWith(join('packages', 'db', 'src'))) continue;
  if (/new (pg\.)?Pool\(/.test(readFileSync(f, 'utf8'))) problems.push(`${f}: builds its own pool; use getPool() from @buffrsandbox/db`);
}
if (problems.length) { console.error(problems.join('\n')); console.error(`FAIL: ${problems.length} problems`); process.exit(1); }
console.log(`ok: ${services} services call the hardening helper; one pool factory`);
