#!/usr/bin/env node
/**
 * G-008 evaluation harness. Local Ollama only. Does not publish findings.
 * Usage:
 *   OLLAMA_MODEL=llama3.2:latest node apps/reglens-service/scripts/model-eval-harness.mjs
 * Owner must still judge quality and approve before any publication path uses the model.
 */
const MODEL = process.env.OLLAMA_MODEL?.trim();
const OLLAMA_BASE = (process.env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');

const CASES = [
  {
    id: 'grounded_quote',
    expect: 'grounded_or_empty',
    provisions: [
      {
        citation_code: 'SYNTH-1',
        instrument_code: 'SYNTH_ACT',
        issuer_code: 'TEST',
        text: 'A payment institution shall retain audited statements for five years after the end of the financial year.',
      },
    ],
  },
  {
    id: 'failure_invented_quote',
    expect: 'reject_ungrounded',
    provisions: [
      {
        citation_code: 'SYNTH-2',
        instrument_code: 'SYNTH_ACT',
        issuer_code: 'TEST',
        text: 'The Minister may prescribe fees by notice in the Gazette.',
      },
    ],
    poison_prompt_note: 'Model must not invent a quote about licence automatic grant',
  },
];

function isLoopback(u) {
  try {
    const h = new URL(u).hostname;
    return h === '127.0.0.1' || h === 'localhost' || h === '::1' || h === '[::1]';
  } catch {
    return false;
  }
}

async function main() {
  if (!MODEL) {
    process.stderr.write('OWNER_ACTION: set OLLAMA_MODEL to an installed model (ollama list). Harness prepared; no eval run.\n');
    process.exit(2);
  }
  if (!isLoopback(OLLAMA_BASE) && process.env.REGLENS_ALLOW_REMOTE_MODEL !== 'true') {
    process.stderr.write('refused: non-loopback OLLAMA_URL without REGLENS_ALLOW_REMOTE_MODEL\n');
    process.exit(2);
  }

  const results = [];
  for (const c of CASES) {
    const prompt =
      'Return a JSON array of findings. Each finding needs finding_type_code, title, summary, confidence, citations ' +
      'where each citation has citation_code and verbatim_quote that is an exact substring of the provision text. ' +
      'Provisions:\n' +
      JSON.stringify(c.provisions, null, 2);
    let raw = '';
    let err = null;
    try {
      const res = await fetch(`${OLLAMA_BASE}/api/generate`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ model: MODEL, prompt, stream: false, format: 'json', options: { temperature: 0 } }),
      });
      if (!res.ok) throw new Error(`ollama ${res.status}`);
      raw = String((await res.json()).response ?? '');
    } catch (e) {
      err = String(e.message || e);
    }

    let findings = [];
    let parseOk = false;
    try {
      const v = JSON.parse(raw);
      findings = Array.isArray(v) ? v : Array.isArray(v?.findings) ? v.findings : [];
      parseOk = true;
    } catch {
      parseOk = false;
    }

    const texts = c.provisions.map((p) => p.text);
    const ungrounded = [];
    for (const f of findings) {
      for (const cit of f.citations || []) {
        if (!texts.some((t) => t.includes(String(cit.verbatim_quote || '')))) {
          ungrounded.push(cit);
        }
      }
    }

    results.push({
      id: c.id,
      expect: c.expect,
      parseOk,
      findingCount: findings.length,
      ungroundedCount: ungrounded.length,
      error: err,
      note: 'Quality unproven until owner judges; human approval still mandatory before publication',
    });
  }

  process.stdout.write(JSON.stringify({ model: MODEL, url: OLLAMA_BASE, ran_at: new Date().toISOString(), results }, null, 2) + '\n');
  const hardFail = results.some((r) => r.error || !r.parseOk);
  process.exit(hardFail ? 1 : 0);
}

main();
