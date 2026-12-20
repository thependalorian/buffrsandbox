import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ModelDetector, type CorpusProvision } from './detector';
import { ModelUnavailable, OllamaClient, ollamaConfig } from './ollama-client';

const P: CorpusProvision[] = [{ citation_code: 'A-1', instrument_code: 'ACT-A', issuer_code: 'X', text: 'The holder must renew the licence within 90 days before expiry.' }];
let mode = 'ok';
let server: Server;
let url = '';
const finding = (quote: string) => ({ finding_type_code: 'HORIZONTAL', title: 't', summary: 's', confidence: 0.5, citations: [{ citation_code: 'A-1', verbatim_quote: quote }] });

beforeAll(async () => {
  server = createServer((_req, res) => {
    if (mode === 'hang') return; // never answers: client timeout fires
    res.setHeader('content-type', 'application/json');
    const reply = mode === 'bad' ? 'not json at all' : JSON.stringify({ findings: [finding('must renew the licence'), finding('invented words')] });
    res.end(JSON.stringify({ response: reply }));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => { server.closeAllConnections(); server.close(); });

const cfg = (extra: Partial<{ timeoutMs: number; retries: number }> = {}) => ({ url, model: 'stub', timeoutMs: 2000, retries: 0, ...extra });

describe('OllamaClient', () => {
  it('returns the JSON array and the detector drops the quote that is not a slice of the provision', async () => {
    mode = 'ok';
    const out = await new ModelDetector(new OllamaClient(cfg()), ['HORIZONTAL']).detect(P);
    expect(out).toHaveLength(1);
    expect(out[0].citations[0].verbatim_quote).toBe('must renew the licence');
  });
  it('reports malformed JSON as model_output_invalid after bounded retries', async () => {
    mode = 'bad';
    await expect(new OllamaClient(cfg({ retries: 1 })).complete('p')).rejects.toMatchObject({ code: 'model_output_invalid' });
  });
  it('times out as ollama_unreachable', async () => {
    mode = 'hang';
    await expect(new OllamaClient(cfg({ timeoutMs: 150 })).complete('p')).rejects.toMatchObject({ code: 'ollama_unreachable' });
  });
  it('is unreachable when nothing listens', async () => {
    await expect(new OllamaClient({ url: 'http://127.0.0.1:1', model: 'stub', timeoutMs: 500, retries: 0 }).complete('p')).rejects.toBeInstanceOf(ModelUnavailable);
  });
});

describe('ollamaConfig data rule', () => {
  it('refuses a non-loopback URL unless explicitly allowed, and requires a model', () => {
    expect(() => ollamaConfig({ OLLAMA_URL: 'http://10.0.0.5:11434', OLLAMA_MODEL: 'm' })).toThrow(/remote_model_refused/);
    expect(() => ollamaConfig({ OLLAMA_URL: 'http://10.0.0.5:11434', OLLAMA_MODEL: 'm', REGLENS_ALLOW_REMOTE_MODEL: 'true' })).not.toThrow();
    expect(() => ollamaConfig({ OLLAMA_MODEL: 'm' })).not.toThrow();
    expect(() => ollamaConfig({})).toThrow(/model_not_selected/);
  });
});
