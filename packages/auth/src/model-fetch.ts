/**
 * Call an operator-configured model endpoint (for example a local Ollama server).
 *
 * This is neither a call to another platform service (serviceFetch, which attaches the service token) nor a
 * fetch of a user-supplied document (safeFetchText, which refuses loopback). A model endpoint is chosen by
 * the operator in configuration, so loopback is allowed here, and the platform's service credentials are never
 * sent to it. The URL must be http or https with no embedded credentials, redirects are refused, and a timeout is
 * mandatory so a model that never answers cannot hold a request open.
 *
 * Which hosts are acceptable is a policy of the caller (the RegLens model data rule): this helper only enforces
 * the transport properties that hold for every model endpoint.
 */
export class ModelEndpointError extends Error {
  constructor(readonly reason: "not_a_url" | "unsupported_protocol" | "credentials_in_url") {
    super(`model_endpoint: ${reason}`);
    this.name = "ModelEndpointError";
  }
}

/** Call a language model endpoint over http or https with a timeout. Refuses a URL that is not http or https or carries credentials, and strips service-token, authorization and cookie headers. */
export async function modelFetch(
  raw: string,
  init: { method?: string; body?: string; timeoutMs: number; headers?: Record<string, string> },
): Promise<Response> {
  let url: URL;
  try { url = new URL(raw); } catch { throw new ModelEndpointError("not_a_url"); }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new ModelEndpointError("unsupported_protocol");
  if (url.username || url.password) throw new ModelEndpointError("credentials_in_url");
  const headers = { ...(init.headers ?? {}) };
  for (const name of Object.keys(headers)) {
    if (/^(x-service-token|authorization|cookie)$/i.test(name)) delete headers[name];
  }
  return fetch(url, {
    method: init.method ?? "GET",
    headers,
    body: init.body,
    redirect: "error",
    signal: AbortSignal.timeout(init.timeoutMs),
  });
}
