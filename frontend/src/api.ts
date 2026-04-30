export type ApiError = { status: number; message: string; details?: unknown };

export async function api<T>(
  path: string,
  init: RequestInit = {}
): Promise<T> {
  const resp = await fetch(`/api${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
    ...init,
  });
  if (!resp.ok) {
    let body: unknown = undefined;
    try {
      body = await resp.json();
    } catch {
      // ignore
    }
    const err: ApiError = {
      status: resp.status,
      message: (body as { detail?: string })?.detail || resp.statusText,
      details: body,
    };
    throw err;
  }
  if (resp.status === 204) return undefined as T;
  return resp.json();
}
