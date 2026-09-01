import { randomUUID } from "node:crypto";
import Redis from "ioredis";

/**
 * Thin Redis pub/sub wrapper — the platform's one async domain-event channel.
 * Fire-and-forget by design: no persistence, no replay, no delivery guarantee.
 * Use it to decouple a table's owner from services that only need to react to
 * a change, never for anything that must not be lost (money movement, audit,
 * regulatory state) — those stay synchronous HTTP to the owning service.
 */

const REDIS_URL = process.env.REDIS_URL || "redis://127.0.0.1:6379";

let publisher: Redis | null = null;

function getPublisher(): Redis {
  if (!publisher) {
    publisher = new Redis(REDIS_URL, { lazyConnect: false, maxRetriesPerRequest: 1 });
    publisher.on("error", () => {
      // Fire-and-forget: a Redis outage must never surface as a request failure.
    });
  }
  return publisher;
}

export type DomainEvent<T = Record<string, unknown>> = {
  event_id: string;
  occurred_at: string;
  payload: T;
};

/** Never throws. A publish failure is logged nowhere on purpose — the
 *  triggering request already succeeded on its own terms before this runs. */
export async function publishEvent<T extends Record<string, unknown>>(
  channel: string,
  payload: T,
): Promise<void> {
  const event: DomainEvent<T> = {
    event_id: randomUUID(),
    occurred_at: new Date().toISOString(),
    payload,
  };
  try {
    await getPublisher().publish(channel, JSON.stringify(event));
  } catch {
    // best-effort
  }
}

/**
 * One dedicated subscriber connection per process (ioredis requires a
 * connection in subscriber mode to be separate from one issuing other
 * commands). A handler error is caught per-message so one bad event never
 * kills the subscription.
 */
export function subscribeEvents<T = Record<string, unknown>>(
  channel: string,
  handler: (payload: T, event: DomainEvent<T>) => Promise<void> | void,
): void {
  const sub = new Redis(REDIS_URL, { lazyConnect: false });
  sub.on("error", () => {
    // best-effort; the publisher side already tolerates a down Redis
  });
  sub.subscribe(channel).catch(() => {});
  sub.on("message", (ch, raw) => {
    if (ch !== channel) return;
    void (async () => {
      try {
        const event = JSON.parse(raw) as DomainEvent<T>;
        await handler(event.payload, event);
      } catch {
        // one malformed or failing event must not stop the subscriber
      }
    })();
  });
}
