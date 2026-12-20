/**
 * Structured logger for every service: one JSON object per line on standard output (errors and warnings on standard error), so a log
 * collector can parse it. Services log through this module and never call the console directly (DESIGN_SYSTEM §0 rule 9, `guard:logging`).
 * Fields must not carry secrets or raw personal data.
 */
export type LogFields = Record<string, unknown>;
export type Logger = {
  info: (message: string, fields?: LogFields) => void;
  warn: (message: string, fields?: LogFields) => void;
  error: (message: string, fields?: LogFields) => void;
};

function write(stream: NodeJS.WriteStream, level: string, service: string, message: string, fields?: LogFields): void {
  stream.write(`${JSON.stringify({ ts: new Date().toISOString(), level, service, message, ...fields })}\n`);
}

/** Creates the logger for one service; the service name is stamped on every line. */
export function createLogger(service: string): Logger {
  return {
    info: (message, fields) => write(process.stdout, 'info', service, message, fields),
    warn: (message, fields) => write(process.stderr, 'warn', service, message, fields),
    error: (message, fields) => write(process.stderr, 'error', service, message, fields),
  };
}
