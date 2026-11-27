export type ApiEnvelope<T> = { ok: true; data: T } | { ok: false; error: string };

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  let payload: ApiEnvelope<T> | null = null;
  try {
    payload = (await res.json()) as ApiEnvelope<T>;
  } catch {
    /* non-json response */
  }

  if (!res.ok || !payload || payload.ok === false) {
    const message = payload && payload.ok === false ? payload.error : `خطا در ارتباط با سرور (${res.status})`;
    throw new Error(message);
  }
  return payload.data;
}

export const apiGet = <T>(url: string) => api<T>(url, { method: "GET" });

export const apiPost = <T>(url: string, body?: unknown) =>
  api<T>(url, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export const apiPatch = <T>(url: string, body?: unknown) =>
  api<T>(url, { method: "PATCH", body: body === undefined ? undefined : JSON.stringify(body) });

export const apiDelete = <T>(url: string) => api<T>(url, { method: "DELETE" });
