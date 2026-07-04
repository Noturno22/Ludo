"use client";

/**
 * Lightweight fetch wrapper used by all client screens.
 * - Credentials: same-origin (so the JWT cookie rides along automatically)
 * - JSON bodies are stringified for you
 * - On !ok, throws an Error with the server-provided message (if any)
 */
export async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options?.headers as Record<string, string> | undefined),
  };

  let body = options?.body;
  if (body && typeof body === "object" && !(body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(body);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    body,
    credentials: "same-origin",
  });

  let payload: any = null;
  const ct = res.headers.get("content-type") || "";
  if (ct.includes("application/json")) {
    payload = await res.json().catch(() => null);
  } else {
    payload = await res.text().catch(() => null);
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
