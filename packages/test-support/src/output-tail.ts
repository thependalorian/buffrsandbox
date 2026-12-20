import type { Readable } from 'node:stream';

const MAX_LINES = 200;
const MIN_SECRET = 8; // shorter values (PORT, flags) would redact ordinary words

/** Keeps the last lines a child printed, with every env value replaced, so a failed start is diagnosable without leaking secrets. */
export class OutputTail {
  private lines: string[] = [];
  private partial = '';
  private secrets: string[];

  constructor(env: Record<string, string | undefined>) {
    this.secrets = Object.values(env).filter((v): v is string => typeof v === 'string' && v.length >= MIN_SECRET).sort((a, b) => b.length - a.length);
  }

  attach(...streams: (Readable | null)[]): void {
    for (const s of streams) s?.on('data', (b: Buffer | string) => this.push(String(b)));
  }

  private push(chunk: string): void {
    const parts = (this.partial + chunk).split('\n');
    this.partial = parts.pop() ?? '';
    for (const l of parts) this.lines.push(this.redact(l));
    if (this.lines.length > MAX_LINES) this.lines.splice(0, this.lines.length - MAX_LINES);
  }

  private redact(line: string): string {
    let out = line;
    for (const s of this.secrets) out = out.split(s).join('[redacted]');
    return out;
  }

  /** The recent output, or an empty string when the child printed nothing. */
  text(): string {
    const all = this.partial ? [...this.lines, this.redact(this.partial)] : this.lines;
    return all.join('\n');
  }
}
