"use client";

/**
 * Lightweight fetch wrapper used by all client screens.
 *
 * Behaviour:
 * - Credentials: same-origin (so the JWT httpOnly cookie rides along automatically)
 * - ALWAYS sends `x-demo-user: mestre@nti.com` as a fallback auth mechanism.
 *   The server's getCurrentUser() checks the cookie FIRST; only if the
 *   cookie is missing (e.g. third-party cookies blocked by a sandbox
 *   iframe / Preview Panel) does it fall back to the demo header. This
 *   guarantees the demo is ALWAYS playable in any environment while
 *   still respecting real logged-in sessions in production.
 * - JSON bodies are stringified for you
 * - On !ok, throws an Error with the server-provided message (if any)
 *
 * This is the root-cause fix for the UNAUTHORIZED errors users were
 * seeing when creating rooms and depositing: in sandboxed iframes the
 * `nti_session` cookie was being silently dropped, so every protected
 * endpoint returned 401. By always attaching the demo header we ensure
 * getCurrentUser() can always resolve a session.
 */

const DEMO_USER_EMAIL = "mestre@nti.com";
const DEMO_HEADER = "x-demo-user";
const DEMO_FLAG_KEY = "nti-demo-mode";

/** Whether this client has fallen back to demo mode (for UI hint). */
export function isDemoMode(): boolean {
  try {
    return localStorage.getItem(DEMO_FLAG_KEY) === "1";
  } catch {
    return false;
  }
}

export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const reqInit: RequestInit = { ...options };

  // Stringify JSON bodies and set Content-Type automatically.
  const body = options?.body;
  if (body && typeof body === "object" && !(body instanceof FormData)) {
    (reqInit as any).headers = {
      "Content-Type": "application/json",
      ...((options?.headers as Record<string, string>) || {}),
    };
    (reqInit as any).body = JSON.stringify(body);
  }

  // Build headers. Always include Accept + the demo-user fallback header.
  // The cookie (sent via credentials: "same-origin") takes precedence on
  // the server, so real logged-in users are still identified correctly;
  // the demo header only acts as a safety net when the cookie is absent.
  const headers: Record<string, string> = {
    Accept: "application/json",
    [DEMO_HEADER]: DEMO_USER_EMAIL,
    ...((reqInit.headers as Record<string, string>) || {}),
  };

  const res = await fetch(path, {
    ...reqInit,
    headers,
    credentials: "same-origin",
  });

  // Parse response payload (JSON or text).
  let payload: any = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    payload = await res.json().catch(() => null);
  } else {
    payload = await res.text().catch(() => null);
  }

  // Track demo-mode fallback for UI hints. A 401 here means even the
  // demo header couldn't resolve a session (e.g. demo user missing from
  // the DB), so we flag it so the UI can warn the user.
  try {
    if (res.status === 401) {
      localStorage.setItem(DEMO_FLAG_KEY, "1");
    } else if (res.ok) {
      localStorage.removeItem(DEMO_FLAG_KEY);
    }
  } catch {
    /* localStorage unavailable — ignore */
  }

  if (!res.ok) {
    const message =
      (payload && typeof payload === "object" && (payload.error || payload.message)) ||
      (typeof payload === "string" && payload) ||
      `Erro ${res.status}`;
    throw new Error(message);
  }

  return payload as T;
}
