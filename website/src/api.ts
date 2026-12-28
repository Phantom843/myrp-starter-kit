import type { Courier, ErrorCode, LogPage, Player, Status } from "../shared/api.ts";

export class ApiError extends Error {
  readonly code: ErrorCode | "offline";
  constructor(code: ErrorCode | "offline") {
    super(code);
    this.code = code;
  }
}

async function request<T>(path: string, options: { body?: object; signal?: AbortSignal } = {}): Promise<T> {
  const { body, signal } = options;
  let response: Response;
  try {
    response = await fetch("/api" + path, body
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal }
      : { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("offline");
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(data?.error ?? "server_error");
  return data as T;
}

export const api = {
  status: (signal?: AbortSignal) => request<Status>("/status", { signal }),
  me: (signal?: AbortSignal) => request<Player>("/me", { signal }),
  login: (username: string, password: string) => request<Player>("/login", { body: { username, password } }),
  logout: () => request<void>("/logout", { body: {} }),
  changePassword: (current: string, next: string) => request<void>("/password", { body: { current, next } }),
  couriers: (signal?: AbortSignal) => request<Courier[]>("/couriers", { signal }),
  adminLog: (filter: { action: string; name: string; before?: number }, signal?: AbortSignal) => {
    const query = new URLSearchParams({ action: filter.action, name: filter.name });
    if (filter.before) query.set("before", String(filter.before));
    return request<LogPage>(`/admin/log?${query}`, { signal });
  },
};
