export type StatusTone = "ok" | "warn" | "bad" | "neutral";

/**
 * A status is read as whole words (split on underscore, hyphen and space), never as substrings, so INACTIVE is not ACTIVE,
 * UNAUTHORIZED is not AUTHORIZED and NOT_APPROVED is not APPROVED. A negation word anywhere in the status makes it bad.
 * The bad words are checked first, then the warning words, then the good words. Anything unknown is neutral.
 */
const NEGATIONS = new Set(["NOT", "NO", "UN", "NON"]);
const NEGATED_PREFIX = /^(IN|UN|NON|DIS|MIS)(ACTIVE|AUTHORIZED|AUTHORISED|APPROVED|VALID|VERIFIED|READY|PASSED|OPEN|ISSUED)$/;

const BAD = new Set(["REVOKED", "REJECTED", "CLOSED", "FAILED", "FAILURE", "ERROR", "SUSPENDED", "SUSPENDING", "SUSPEND", "STALE", "DENIED", "EXPIRED", "BLOCKED", "BREACHED", "UNAVAILABLE", "UNAUTHORIZED", "UNAUTHORISED", "INACTIVE", "INVALID", "CANCELLED", "CANCELED", "TERMINATED", "WITHDRAWN"]);
const WARN = new Set(["PENDING", "DRAFT", "PROVISIONING", "AWAITING", "REVIEW", "TESTING"]);
const OK = new Set(["ACTIVE", "AUTHORIZED", "READY", "APPROVED", "ISSUED", "POSTED", "OPEN", "SUCCESS", "PASSED", "OK", "GENERATED"]);

export function statusTone(status: string): StatusTone {
  const words = status.toUpperCase().split(/[\s_-]+/).filter(Boolean);
  if (words.length === 0) return "neutral";
  const negated = words.some((w) => NEGATIONS.has(w) || NEGATED_PREFIX.test(w));
  if (negated || words.some((w) => BAD.has(w))) return "bad";
  if (words.some((w) => WARN.has(w))) return "warn";
  if (words.some((w) => OK.has(w))) return "ok";
  return "neutral";
}
