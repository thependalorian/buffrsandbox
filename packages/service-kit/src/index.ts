import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { corsOptions, createTenantMiddleware, DatabaseErrorFilter, enforceBootGuard } from "@buffrsandbox/auth";
import { hardenService } from "@buffrsandbox/db";
import { createLogger, createTraceMiddleware } from "@buffrsandbox/telemetry";

export type ServiceOptions = {
  /** The service name: used for the boot guard, hardening, tracing and the log line. */
  name: string;
  /** Default port; `PORT` overrides it. */
  port: number;
  /** Environment variables the boot guard refuses to start without. */
  requiredEnv?: string[];
  /**
   * Routes that carry no platform session on purpose (for example open-banking
   * resource servers that authenticate with an OAuth access token). Each entry
   * is "METHOD /path"; list them in docs/API.md §8.
   */
  openRoutes?: string[];
};

/**
 * The one way a service starts: refuse an insecure boot, harden (evidence, idempotency, readiness, shutdown), allow only the configured origins,
 * authenticate the tenant, map database errors, trace requests, listen. Every service that starts this way gets a change to the sequence once.
 */
export async function startService(appModule: new () => unknown, o: ServiceOptions): Promise<void> {
  enforceBootGuard(o.name, o.requiredEnv ?? []);
  const app = await NestFactory.create(appModule, { logger: ["error", "warn", "log"] });
  hardenService(app, o.name);
  app.enableCors(corsOptions());
  app.use(createTenantMiddleware({ openRoutes: o.openRoutes ?? [] }));
  app.useGlobalFilters(new DatabaseErrorFilter());
  app.use(createTraceMiddleware(o.name));
  const port = Number(process.env.PORT) || o.port;
  await app.listen(port, "0.0.0.0");
  createLogger(o.name).info("listening", { port });
}
