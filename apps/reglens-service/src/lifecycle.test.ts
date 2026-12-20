import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getPool, PLATFORM_OPERATOR_ORG_ID } from '@buffrsandbox/db';
import { Fixtures, NIL, Stack, type TestUser } from '../../../packages/test-support/src/index';

/**
 * RegLens finding lifecycle against the live identity and RegLens services (gap G-008).
 * Detection is not built, so findings are submitted. These tests prove the lifecycle is real:
 * states and transitions come from configuration, a human decision is persisted, a service cannot
 * decide or publish, an unapproved finding cannot publish, and a restart loses nothing.
 */
const ROOT = join(process.cwd(), '../..');
const SERVICE_TOKEN = `test-${randomBytes(16).toString('hex')}`;
const pool = getPool();
const stack = new Stack(ROOT, [{ name: 'identity-service' }, { name: 'reglens-service' }], {
  MFA_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
  SANDBOX_SERVICE_TOKEN: SERVICE_TOKEN,
  UPSTREAM_IDENTITY: 'http://127.0.0.1:{identity-service}',
  OLLAMA_URL: 'http://127.0.0.1:1', // nothing listens: the model path must answer 503, never reach a real model
  OLLAMA_MODEL: 'unreachable-test-model',
  OLLAMA_RETRIES: '0',
});
const fx = new Fixtures(pool, stack);
const R = 'reglens-service';
const svc = { 'x-service-token': SERVICE_TOKEN };
let reviewer: TestUser; let second: TestUser; let outsider: TestUser;
let corpusCitation: { citation_code: string; quote: string };

beforeAll(async () => {
  await stack.start();
  reviewer = await fx.user('reviewer', 'REGULATOR', PLATFORM_OPERATOR_ORG_ID);
  second = await fx.user('admin', 'PLATFORM_ADMIN', PLATFORM_OPERATOR_ORG_ID);
  const own = await fx.org('own');
  outsider = await fx.user('innovator', 'INNOVATOR_USER', own);
  for (const u of [reviewer, second]) { await fx.login(u); await fx.enrolAndVerify(u); }
  await fx.login(outsider);
  const prov = await pool.query(`SELECT citation_code, verbatim_excerpt FROM reglens_provisions WHERE org_id = $1 AND verbatim_excerpt IS NOT NULL AND length(verbatim_excerpt) > 40 AND deleted_at IS NULL LIMIT 1`, [PLATFORM_OPERATOR_ORG_ID]);
  const excerpt: string = prov.rows[0].verbatim_excerpt;
  corpusCitation = { citation_code: prov.rows[0].citation_code, quote: excerpt.slice(0, 40) };
}, 300_000);

afterAll(async () => {
  stack.stop();
  await pool.query(`UPDATE reglens_findings SET deleted_at = now() WHERE title LIKE $1 AND deleted_at IS NULL`, [`lifecycle-test ${fx.runId}%`]);
  await pool.query(`UPDATE reglens_runs SET deleted_at = now() WHERE query_text LIKE $1 AND deleted_at IS NULL`, [`lifecycle-test ${fx.runId}%`]);
  await fx.retire();
  await pool.end();
}, 60_000);

const goodFinding = (n: string) => ({ title: `lifecycle-test ${fx.runId} ${n}`, summary: 'Two instruments ask for the same evidence.', finding_type_code: 'HORIZONTAL', citations: [{ citation_code: corpusCitation.citation_code, verbatim_quote: corpusCitation.quote }] });

async function newRun(): Promise<string> {
  const r = await stack.call(R, 'POST', '/runs', { token: reviewer.token, body: { query_text: `lifecycle-test ${fx.runId} run` } });
  expect(r.status).toBe(201);
  return r.json.id;
}
/** A finding that is ready for the human decision. */
async function pendingFinding(n: string): Promise<{ run: string; id: string }> {
  const run = await newRun();
  const f = await stack.call(R, 'POST', `/runs/${run}/findings`, { headers: svc, body: goodFinding(n) });
  expect(f.status).toBe(201);
  const v = await stack.call(R, 'POST', `/findings/${f.json.id}/validate`, { headers: svc });
  expect(v.json.status).toBe('HITL_PENDING');
  return { run, id: f.json.id };
}
const statusOf = async (id: string) => (await pool.query(`SELECT status FROM reglens_findings WHERE id = $1`, [id])).rows[0].status as string;
const logOf = async (id: string) => (await pool.query(`SELECT old_status, new_status FROM reglens_finding_status_log WHERE finding_id = $1 ORDER BY changed_at, status_log_id`, [id])).rows;

describe('run and detection', () => {
  it('a run creates no findings until a detector or a submitter adds one', async () => {
    const run = await newRun();
    const got = await stack.call(R, 'GET', `/runs/${run}`, { token: reviewer.token });
    expect(got.status).toBe(200);
    expect(got.json.findings).toEqual([]);
    expect(got.json.status).toBe('PENDING');
    expect(got.json.coverage.detection_engine).toBe('not run');
  });

  it('a service can submit a finding and it starts DETECTED, with a log row', async () => {
    const run = await newRun();
    const f = await stack.call(R, 'POST', `/runs/${run}/findings`, { headers: svc, body: goodFinding('submit') });
    expect(f.status).toBe(201);
    expect(f.json.status).toBe('DETECTED');
    expect(await logOf(f.json.id)).toEqual([{ old_status: null, new_status: 'DETECTED' }]);
  });

  it('the lifecycle states and moves come from configuration', async () => {
    const { rows } = await pool.query(`SELECT code FROM type_definition WHERE domain = 'reglens_finding_status' AND active = true ORDER BY sort_order`);
    expect(rows.map((r) => r.code)).toEqual(['DETECTED', 'MECHANICALLY_VALIDATED', 'HITL_PENDING', 'REFINEMENT_REQUESTED', 'APPROVED', 'REJECTED', 'PUBLISHED', 'ARCHIVED']);
  });
});

describe('mechanical validation', () => {
  it('a finding whose citations match the corpus moves to HITL_PENDING through MECHANICALLY_VALIDATED', async () => {
    const { id } = await pendingFinding('valid');
    expect(await logOf(id)).toEqual([
      { old_status: null, new_status: 'DETECTED' },
      { old_status: 'DETECTED', new_status: 'MECHANICALLY_VALIDATED' },
      { old_status: 'MECHANICALLY_VALIDATED', new_status: 'HITL_PENDING' },
    ]);
  });

  it('a citation that is not in the corpus, or a quote that is not in the provision, requests refinement', async () => {
    const run = await newRun();
    for (const [n, citations, expected] of [
      ['no-provision', [{ citation_code: 'NOT-A-REAL-CITATION', verbatim_quote: 'anything' }], 'provision_not_in_corpus'],
      ['bad-quote', [{ citation_code: corpusCitation.citation_code, verbatim_quote: 'words that the provision does not contain xyzzy' }], 'quote_not_found_in_provision'],
      ['no-citations', [], undefined],
    ] as Array<[string, unknown[], string | undefined]>) {
      const f = await stack.call(R, 'POST', `/runs/${run}/findings`, { headers: svc, body: { ...goodFinding(n), citations } });
      const v = await stack.call(R, 'POST', `/findings/${f.json.id}/validate`, { headers: svc });
      expect(v.json.status, n).toBe('REFINEMENT_REQUESTED');
      if (expected) expect(v.json.validation.results[0].reason).toBe(expected);
      expect(await statusOf(f.json.id)).toBe('REFINEMENT_REQUESTED');
    }
  });

  it('a revised finding returns to DETECTED and can then be validated', async () => {
    const run = await newRun();
    const f = await stack.call(R, 'POST', `/runs/${run}/findings`, { headers: svc, body: { ...goodFinding('revise'), citations: [] } });
    await stack.call(R, 'POST', `/findings/${f.json.id}/validate`, { headers: svc });
    const rev = await stack.call(R, 'POST', `/findings/${f.json.id}/revise`, { headers: svc, body: { citations: goodFinding('x').citations } });
    expect(rev.json.status).toBe('DETECTED');
    const v = await stack.call(R, 'POST', `/findings/${f.json.id}/validate`, { headers: svc });
    expect(v.json.status).toBe('HITL_PENDING');
  });
});

describe('the human decision', () => {
  it('an unauthenticated decision is rejected', async () => {
    const { id } = await pendingFinding('unauth');
    expect((await stack.call(R, 'POST', `/findings/${id}/hitl`, { body: { action: 'APPROVE' } })).status).toBe(401);
    expect(await statusOf(id)).toBe('HITL_PENDING');
  });

  it('the wrong role is rejected', async () => {
    const { id } = await pendingFinding('wrongrole');
    const r = await stack.call(R, 'POST', `/findings/${id}/hitl`, { token: outsider.token, body: { action: 'APPROVE' } });
    expect(r.status).toBe(403);
    expect(await statusOf(id)).toBe('HITL_PENDING');
  });

  it('a service account cannot approve or publish, even when it also presents a reviewer session', async () => {
    const { id } = await pendingFinding('service');
    for (const path of [`/findings/${id}/hitl`, `/findings/${id}/publish`, `/findings/${id}/archive`]) {
      const alone = await stack.call(R, 'POST', path, { headers: svc, body: { action: 'APPROVE' } });
      expect(alone.status, path).toBe(403);
      const both = await stack.call(R, 'POST', path, { token: reviewer.token, headers: svc, body: { action: 'APPROVE' } });
      expect(both.status, path).toBe(403);
      expect(both.json.error).toBe('service_account_cannot_decide');
    }
    expect(await statusOf(id)).toBe('HITL_PENDING');
  });

  it('a rejection or refinement request must state its reasons', async () => {
    const { id } = await pendingFinding('notes');
    const r = await stack.call(R, 'POST', `/findings/${id}/hitl`, { token: reviewer.token, body: { action: 'REJECT' } });
    expect(r.status).toBe(400);
    expect(r.json.error).toBe('notes_required');
  });

  it('a named reviewer can approve, the decision is logged, and the finding can then be published', async () => {
    const { id } = await pendingFinding('approve');
    const ok = await stack.call(R, 'POST', `/findings/${id}/hitl`, { token: reviewer.token, body: { action: 'APPROVE', notes: 'citations and reading confirmed' } });
    expect(ok.status).toBe(201);
    expect(ok.json.status).toBe('APPROVED');
    const log = await logOf(id);
    expect(log[log.length - 1]).toEqual({ old_status: 'HITL_PENDING', new_status: 'APPROVED' });
    const review = (await pool.query(`SELECT decision_code, decided_by_user_id, mfa_verified_at FROM reglens_review_events WHERE finding_id = $1`, [id])).rows;
    expect(review).toHaveLength(1);
    expect(review[0].decision_code).toBe('APPROVED');
    expect(review[0].decided_by_user_id).toBe(reviewer.id);
    expect(review[0].mfa_verified_at).not.toBeNull();
    expect((await pool.query(`SELECT count(*)::int AS n FROM reglens_publication_events WHERE finding_id = $1`, [id])).rows[0].n).toBe(0);
    const pub = await stack.call(R, 'POST', `/findings/${id}/publish`, { token: second.token });
    expect(pub.status).toBe(201);
    expect(pub.json.status).toBe('PUBLISHED');
    const pubEvents = (await pool.query(`SELECT approved_by_user_id FROM reglens_publication_events WHERE finding_id = $1`, [id])).rows;
    expect(pubEvents).toEqual([{ approved_by_user_id: second.id }]);
    expect((await pool.query(`SELECT count(*)::int AS n FROM conformance_unapproved_reglens_publications p JOIN reglens_publication_events e ON e.id::text = p.id WHERE e.finding_id = $1`, [id])).rows[0].n).toBe(0);
    // the retired columns and compatibility view are gone (0116)
    expect((await pool.query(`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'reglens_findings' AND column_name IN ('hitl_by_user_id', 'hitl_at', 'hitl_notes', 'published_at', 'published_by_user_id', 'finding_class')`)).rows[0].n).toBe(0);
    expect((await pool.query(`SELECT count(*)::int AS n FROM information_schema.views WHERE table_name LIKE 'buffr_reglens_%'`)).rows[0].n).toBe(0);
    const visible = await stack.call(R, 'GET', '/findings/published', { token: outsider.token });
    const seen = visible.json.findings.find((f: { id: string }) => f.id === id);
    expect(seen).toBeTruthy();
    expect(seen.published_at).toBeTruthy();
    expect(seen.finding_type_code).toBe('HORIZONTAL');
    expect(seen.review_notes).toBeUndefined();
  });

  it('an unapproved finding cannot be published', async () => {
    const { id } = await pendingFinding('unapproved');
    const r = await stack.call(R, 'POST', `/findings/${id}/publish`, { token: reviewer.token });
    expect(r.status).toBe(409);
    expect(r.json.error).toBe('invalid_transition');
    expect(await statusOf(id)).toBe('HITL_PENDING');
    expect((await pool.query(`SELECT count(*)::int AS n FROM reglens_publication_events WHERE finding_id = $1`, [id])).rows[0].n).toBe(0);
    const visible = await stack.call(R, 'GET', '/findings/published', { token: outsider.token });
    expect(visible.json.findings.some((f: { id: string }) => f.id === id)).toBe(false);
  });

  it('a finding that is not waiting for review cannot be decided', async () => {
    const run = await newRun();
    const f = await stack.call(R, 'POST', `/runs/${run}/findings`, { headers: svc, body: goodFinding('early') });
    const r = await stack.call(R, 'POST', `/findings/${f.json.id}/hitl`, { token: reviewer.token, body: { action: 'APPROVE' } });
    expect(r.status).toBe(409);
    expect(await statusOf(f.json.id)).toBe('DETECTED');
  });

  it('a rejected finding cannot be published, and a refinement request returns the finding to the analyst', async () => {
    const rej = await pendingFinding('rejected');
    expect((await stack.call(R, 'POST', `/findings/${rej.id}/hitl`, { token: reviewer.token, body: { action: 'REJECT', notes: 'reading is wrong' } })).json.status).toBe('REJECTED');
    expect((await stack.call(R, 'POST', `/findings/${rej.id}/publish`, { token: reviewer.token })).status).toBe(409);
    const ref = await pendingFinding('refine');
    expect((await stack.call(R, 'POST', `/findings/${ref.id}/hitl`, { token: reviewer.token, body: { action: 'REFINE', notes: 'quote the second limb' } })).json.status).toBe('REFINEMENT_REQUESTED');
    expect((await stack.call(R, 'POST', `/findings/${ref.id}/revise`, { headers: svc, body: {} })).json.status).toBe('DETECTED');
  });

  it('a decision needs fresh MFA', async () => {
    const { id } = await pendingFinding('stalemfa');
    await fx.setMfaAge(reviewer, 45);
    const r = await stack.call(R, 'POST', `/findings/${id}/hitl`, { token: reviewer.token, body: { action: 'APPROVE' } });
    expect(r.status).toBe(403);
    expect(r.json.error).toBe('mfa_step_up_required');
    expect(await statusOf(id)).toBe('HITL_PENDING');
    await fx.setMfaAge(reviewer, 0);
  });
});

describe('restart', () => {
  it('a pending finding is still pending after the service restarts, and can then be decided', async () => {
    const { id, run } = await pendingFinding('restart');
    await stack.restart(R);
    expect(await statusOf(id)).toBe('HITL_PENDING');
    const got = await stack.call(R, 'GET', `/runs/${run}`, { token: reviewer.token });
    expect(got.json.findings[0].status).toBe('HITL_PENDING');
    expect(got.json.status).toBe('AWAITING_HITL');
    const ok = await stack.call(R, 'POST', `/findings/${id}/hitl`, { token: reviewer.token, body: { action: 'APPROVE', notes: 'after restart' } });
    expect(ok.json.status).toBe('APPROVED');
    const done = await stack.call(R, 'GET', `/runs/${run}`, { token: reviewer.token });
    expect(done.json.status).toBe('COMPLETED');
  });

  it('an approval survives a restart and publication still works afterwards', async () => {
    const { id } = await pendingFinding('restart-approved');
    await stack.call(R, 'POST', `/findings/${id}/hitl`, { token: reviewer.token, body: { action: 'APPROVE', notes: 'ok' } });
    await stack.restart(R);
    expect(await statusOf(id)).toBe('APPROVED');
    expect((await stack.call(R, 'POST', `/findings/${id}/publish`, { token: reviewer.token })).json.status).toBe('PUBLISHED');
  });

  it('nothing else about the non-existent finding changes: an unknown id is not found', async () => {
    const r = await stack.call(R, 'POST', `/findings/${NIL}/hitl`, { token: reviewer.token, body: { action: 'APPROVE' } });
    expect(r.status).toBe(404);
  });
});

describe('detector and risk-demo runner', () => {
  it('the rule detector records findings that are citation-checked and wait for a human', async () => {
    const run = await newRun();
    const d = await stack.call(R, 'POST', `/runs/${run}/detect`, { headers: svc, body: { detector: 'rules' } });
    expect(d.status).toBe(201);
    expect(d.json.findings.length).toBeGreaterThan(0);
    for (const f of d.json.findings) expect(['HITL_PENDING', 'REFINEMENT_REQUESTED']).toContain(f.status);
    expect(d.json.findings.some((f: { status: string }) => f.status === 'HITL_PENDING')).toBe(true);
    expect((await pool.query(`SELECT count(*)::int AS n FROM reglens_findings WHERE run_id = $1 AND status IN ('APPROVED','PUBLISHED')`, [run])).rows[0].n).toBe(0);
    await pool.query(`UPDATE reglens_findings SET deleted_at = now() WHERE run_id = $1`, [run]);
  });

  it('the model detector answers 503 when Ollama is unreachable', async () => {
    const run = await newRun();
    const d = await stack.call(R, 'POST', `/runs/${run}/detect`, { headers: svc, body: { detector: 'model' } });
    expect(d.status).toBe(503);
    expect(d.json.error).toBe('ollama_unreachable');
    expect((await stack.call(R, 'POST', `/runs/${run}/detect`, { headers: svc, body: { detector: 'bogus' } })).status).toBe(400);
  });

  it('precheck and compare refuse an outsider, validate their input, and answer 503 when no model is reachable', async () => {
    const draft = { draft_title: `lifecycle-test ${fx.runId} draft`, draft_text: 'Providers must retain records for five years.' };
    const pair = { label_a: 'Namibia', label_b: 'Kenya', topic: 'consent' };
    for (const [path, body] of [['/precheck', draft], ['/compare', pair]] as const) {
      expect((await stack.call(R, 'POST', path, { body })).status).toBe(401);
      expect((await stack.call(R, 'POST', path, { token: outsider.token, body })).status).toBe(403);
    }
    expect((await stack.call(R, 'POST', '/precheck', { headers: svc, body: { draft_title: 'x' } })).json.error).toBe('draft_text_required');
    expect((await stack.call(R, 'POST', '/precheck', { headers: svc, body: { draft_text: 'x' } })).json.error).toBe('draft_title_required');
    expect((await stack.call(R, 'POST', '/compare', { headers: svc, body: { label_b: 'b', topic: 't' } })).json.error).toBe('label_a_required');
    expect((await stack.call(R, 'POST', '/compare', { headers: svc, body: { label_a: 'a', topic: 't' } })).json.error).toBe('label_b_required');
    expect((await stack.call(R, 'POST', '/compare', { headers: svc, body: { label_a: 'a', label_b: 'b' } })).json.error).toBe('topic_required');
    for (const [path, body] of [['/precheck', draft], ['/compare', pair]] as const) {
      const r = await stack.call(R, 'POST', path, { headers: svc, body });
      expect(r.status).toBe(503);
      expect(r.json.error).toBe('ollama_unreachable');
    }
  });

  it.each(['BW', 'FNB', 'SB', 'NED', 'NAMPOST'])('%s-RISK-DEMO produces one HITL_PENDING finding and never publishes', async (code) => {
    const r = await stack.call(R, 'POST', `/risk-demo/${code}-RISK-DEMO`, { headers: svc });
    expect(r.status).toBe(201);
    expect(r.json.status).toBe('HITL_PENDING');
    expect(r.json.checks.length).toBe(3);
    const f = await pool.query(`SELECT status, finding_type_code FROM reglens_findings WHERE id = $1`, [r.json.finding_id]);
    expect(f.rows[0]).toEqual({ status: 'HITL_PENDING', finding_type_code: 'GAP' });
    const pub = await stack.call(R, 'POST', `/findings/${r.json.finding_id}/publish`, { headers: svc });
    expect(pub.status).toBe(403);
    expect(await statusOf(r.json.finding_id)).toBe('HITL_PENDING');
    await pool.query(`UPDATE reglens_findings SET deleted_at = now() WHERE id = $1`, [r.json.finding_id]);
    await pool.query(`UPDATE reglens_runs SET deleted_at = now() WHERE id = $1`, [r.json.run_id]);
  });

  it('an unknown scenario is 404 and an outsider cannot run one', async () => {
    expect((await stack.call(R, 'POST', '/risk-demo/XX-RISK-DEMO', { headers: svc })).status).toBe(404);
    expect((await stack.call(R, 'POST', '/risk-demo/BW-RISK-DEMO', { token: outsider.token })).status).toBe(403);
  });
});
