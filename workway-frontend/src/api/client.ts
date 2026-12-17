// One place for every HTTP call to workway-backend.
// The base URL comes from VITE_API_BASE_URL (default "/api", proxied by Vite in development).

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");
const TOKEN_KEY = "workway_token";

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: string[];
  data?: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.code = data?.code;
    this.errors = data?.errors;
    this.data = data;
  }
}

// ---------- token storage ("Remember me" keeps it after the browser closes) ----------
export const tokenStore = {
  get(): string | null {
    return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
  },
  set(token: string, remember: boolean) {
    this.clear();
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  }
};

// Called when the backend says the session is no longer valid.
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler;
}

type Options = {
  method?: string;
  body?: unknown;
  form?: FormData;
  auth?: boolean;
  raw?: boolean;
};

export async function request<T = any>(path: string, options: Options = {}): Promise<T> {
  const { method = "GET", body, form, auth = true, raw = false } = options;
  const headers: Record<string, string> = {};
  const token = tokenStore.get();

  if (auth && token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined)
    });
  } catch {
    throw new ApiError("Can't reach the WorkWay server. Check that the backend is running.", 0);
  }

  if (raw && response.ok) return (await response.blob()) as T;

  const type = response.headers.get("content-type") || "";
  const data = type.includes("application/json") ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    if (response.status === 401 && auth && token && onUnauthorized) onUnauthorized();
    const message =
      data?.message ||
      (response.status === 429
        ? "Too many requests. Please wait a little and try again."
        : response.status === 502 || response.status === 504
          ? // The Vite dev proxy answers 502/504 when the backend is not running.
            "Can't reach the WorkWay server. Check that the backend is running."
          : "Something went wrong. Please try again.");
    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

export const api = {
  get: <T = any>(path: string) => request<T>(path),
  post: <T = any>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body ?? {} }),
  put: <T = any>(path: string, body?: unknown) => request<T>(path, { method: "PUT", body: body ?? {} }),
  del: <T = any>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T = any>(path: string, field: string, file: File) => {
    const form = new FormData();
    form.append(field, file);
    return request<T>(path, { method: "POST", form });
  },
  blob: (path: string) => request<Blob>(path, { raw: true })
};

export const errorMessage = (error: unknown) =>
  error instanceof ApiError ? error.message : error instanceof Error ? error.message : "Something went wrong.";
