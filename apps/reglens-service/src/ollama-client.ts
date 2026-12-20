import { modelFetch } from '@buffrsandbox/auth';
import type { ModelClient } from './detector';

/**
 * Ollama ModelClient (G-008). Local by default: prompts and findings are not public, so a non-loopback
 * OLLAMA_URL is refused unless REGLENS_ALLOW_REMOTE_MODEL=true. No model name is baked in: OLLAMA_MODEL is required.
 */
export class ModelUnavailable extends Error {
  constructor(readonly code: 'model_not_selected' | 'remote_model_refused' | 'ollama_unreachable' | 'model_output_invalid', detail: string) { super(`${code}: ${detail}`); }
}

export type OllamaConfig = { url: string; model: string; timeoutMs: number; retries: number };

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);

export function ollamaConfig(env: NodeJS.ProcessEnv = process.env): OllamaConfig {
  const url = (env.OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
  const model = env.OLLAMA_MODEL?.trim();
  if (!model) throw new ModelUnavailable('model_not_selected', 'set OLLAMA_MODEL to a model installed in Ollama (ollama list)');
  let host: string;
  try { host = new URL(url).hostname; } catch { throw new ModelUnavailable('remote_model_refused', `OLLAMA_URL is not a valid URL`); }
  if (!LOOPBACK.has(host) && env.REGLENS_ALLOW_REMOTE_MODEL !== 'true') {
    throw new ModelUnavailable('remote_model_refused', `OLLAMA_URL host ${host} is not loopback; prompts and findings must not leave this machine (set REGLENS_ALLOW_REMOTE_MODEL=true only under a written data rule)`);
  }
  return { url, model, timeoutMs: Number(env.OLLAMA_TIMEOUT_MS) || 120_000, retries: Math.min(3, Math.max(0, Number(env.OLLAMA_RETRIES ?? 2))) };
}

/** format:json forces an object, so a single-key object wrapping an array is unwrapped to the array the detector expects. */
function validJson(text: string): string | null {
  try {
    const v = JSON.parse(text);
    if (Array.isArray(v)) return text;
    if (v && typeof v === 'object') {
      const arrays = Object.values(v).filter(Array.isArray);
      if (arrays.length === 1) return JSON.stringify(arrays[0]);
    }
  } catch { /* fall through */ }
  return null;
}

export class OllamaClient implements ModelClient {
  constructor(private readonly cfg: OllamaConfig = ollamaConfig()) {}

  async complete(prompt: string): Promise<string> {
    let last = 'no attempt made';
    for (let attempt = 0; attempt <= this.cfg.retries; attempt++) {
      if (attempt > 0) await new Promise((r) => setTimeout(r, 250 * 2 ** (attempt - 1)));
      let res: Response;
      try {
        res = await modelFetch(`${this.cfg.url}/api/generate`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ model: this.cfg.model, prompt, stream: false, format: 'json', options: { temperature: 0 } }),
          timeoutMs: this.cfg.timeoutMs,
        });
      } catch (e) {
        last = `${this.cfg.url} unreachable or timed out (${(e as Error).name}); start Ollama (ollama serve)`;
        continue;
      }
      if (!res.ok) { last = `Ollama answered ${res.status}; check that model ${this.cfg.model} is installed (ollama list)`; if (res.status < 500 && res.status !== 429) break; continue; }
      let text = '';
      try { text = String(((await res.json()) as { response?: string }).response ?? ''); } catch { /* handled below */ }
      const ok = validJson(text);
      if (ok) return ok;
      last = 'the model did not return a JSON array';
      // A reachable model that answers badly is retried like any other failure, then reported as output, not outage.
      if (attempt === this.cfg.retries) throw new ModelUnavailable('model_output_invalid', last);
    }
    throw new ModelUnavailable('ollama_unreachable', last);
  }
}
