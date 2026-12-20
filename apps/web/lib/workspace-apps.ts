"use client";
import { useEffect, useState } from "react";
import type { ApiResult } from "./api";
import { getAllowedWorkspaceUrl } from "./workspace-origins";

/** The three workspace apps served by workspace-ingress-service. */
export type WorkspaceAppName = "ide" | "terminal" | "notebook";
type FetchApi = (path: string, init?: RequestInit) => Promise<ApiResult>;

/** Asks workspace-service for a one-time app URL (a 60 second ticket) and checks it against the frame origins. */
async function requestAppUrl(fetchApi: FetchApi, workspaceId: string, app: WorkspaceAppName): Promise<{ url: string | null; error: string | null }> {
  const r = await fetchApi(`/workspaces/${workspaceId}/app-session`, { method: "POST", body: JSON.stringify({ app }) });
  const data = (r.data ?? {}) as { url?: string; error?: string };
  if (!r.ok || data.error) return { url: null, error: data.error || r.error || "app_session_failed" };
  const url = getAllowedWorkspaceUrl(data.url);
  return url ? { url, error: null } : { url: null, error: "app_origin_not_allowed" };
}

/**
 * A fresh app URL for an iframe while `enabled`. A ticket is good once, so each mount (or `nonce` change)
 * asks for a new one; the ingress then keeps the session in a cookie for that app host.
 */
export function useWorkspaceAppUrl(fetchApi: FetchApi, workspaceId: string, app: WorkspaceAppName, enabled: boolean, nonce = 0) {
  const [state, setState] = useState<{ url: string | null; error: string | null }>({ url: null, error: null });
  useEffect(() => {
    if (!enabled || !workspaceId) {
      setState({ url: null, error: null });
      return;
    }
    let cancelled = false;
    void requestAppUrl(fetchApi, workspaceId, app).then((s) => {
      if (!cancelled) setState(s);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchApi, workspaceId, app, enabled, nonce]);
  return state;
}

/**
 * Opens an app in a new tab with a fresh ticket. The tab is opened inside the click, before the request,
 * so popup blockers allow it; the opener link is cut before the app loads.
 */
export async function openAppInNewTab(fetchApi: FetchApi, workspaceId: string, app: WorkspaceAppName): Promise<string | null> {
  const tab = window.open("about:blank", "_blank");
  const { url, error } = await requestAppUrl(fetchApi, workspaceId, app);
  if (!tab) return "popup_blocked";
  if (!url) {
    tab.close();
    return error;
  }
  tab.opener = null;
  tab.location.href = url;
  return null;
}
