import { getToken, clearToken } from "./auth-storage";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://10.0.2.2:3000";

export async function api<T>(
  path: string,
  options?: RequestInit & { body?: any }
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    Accept: "application/json",
    "x-demo-user": "mestre@nti.com",
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  if (options?.body && typeof options.body === "object") {
    headers["Content-Type"] = "application/json";
    options.body = JSON.stringify(options.body);
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    await clearToken();
    throw new Error("Sessão expirada");
  }

  const payload = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      (payload && (payload.error || payload.message)) ||
      `Erro ${res.status}`;
    throw new Error(message);
  }

  return payload as T;
}
