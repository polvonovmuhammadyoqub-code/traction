import { useAuthStore } from "@/stores/authStore";
import type {
  Input,
  Item,
  Kind,
  Profile,
  Report,
  Schedule,
  Tokens,
} from "@shared/index";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshAccessToken(): Promise<boolean> {
  const { refreshToken, setTokens } = useAuthStore.getState();
  const current = () => refreshToken === useAuthStore.getState().refreshToken;
  const clearAuth = () => {
    if (current()) useAuthStore.getState().clearAuth();
  };
  if (!refreshToken) {
    clearAuth();
    return false;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      signal: AbortSignal.timeout(20000),
    });

    if (!res.ok) {
      if (![400, 401, 403].includes(res.status)) throw new Error();
      clearAuth();
      return false;
    }

    const json = await res.json();
    const data = json.data as Tokens | undefined;
    if (data?.accessToken && data?.refreshToken && data?.sessionId) {
      if (!current()) return false;
      setTokens({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        sessionId: data.sessionId,
      });
      return true;
    }

    throw new Error();
  } catch {
    throw new ApiError("TEMPORARY", "Aloqa uzildi. Internetni tekshirib, qayta urining.", 503);
  }
}

export interface RequestOptions extends RequestInit {
  timeoutMs?: number;
  skipAuth?: boolean;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    timeoutMs = 45000,
    skipAuth = false,
    headers,
    signal,
    ...rest
  } = options;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  if (signal) {
    signal.addEventListener("abort", () => controller.abort());
  }

  const makeHeaders = () => {
    const h = new Headers(headers);
    if (!h.has("Content-Type") && !(rest.body instanceof FormData)) {
      h.set("Content-Type", "application/json");
    }
    if (!skipAuth) {
      const token = useAuthStore.getState().accessToken;
      if (token) {
        h.set("Authorization", `Bearer ${token}`);
      }
    }
    return h;
  };

  try {
    const sent = useAuthStore.getState();
    let response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: makeHeaders(),
      signal: controller.signal,
    });

    if (response.status === 401 && !skipAuth) {
      const active = useAuthStore.getState();
      if (active.user?.id !== sent.user?.id || !active.refreshToken)
        throw new ApiError("SESSION", "Sessiya o‘zgardi", 401);
      if (sent.accessToken === active.accessToken && !refreshPromise) {
        refreshPromise = refreshAccessToken().finally(() => {
          refreshPromise = null;
        });
      }
      const refreshed =
        sent.accessToken !== active.accessToken || (await refreshPromise);
      if (useAuthStore.getState().user?.id !== sent.user?.id)
        throw new ApiError("SESSION", "Sessiya o‘zgardi", 401);
      if (refreshed) {
        response = await fetch(`${API_BASE_URL}${path}`, {
          ...rest,
          headers: makeHeaders(),
          signal: controller.signal,
        });
      }
    }

    if (
      !skipAuth &&
      response.status === 401 &&
      useAuthStore.getState().user?.id === sent.user?.id
    )
      useAuthStore.getState().clearAuth();
    if (!response.ok) {
      let code = `HTTP_${response.status}`;
      let message = response.statusText || "Request failed";
      try {
        const errJson = await response.json();
        if (errJson?.error) {
          code = errJson.error.code || code;
          message = errJson.error.message || message;
        }
      } catch {
        // Ignore JSON parse error
      }
      throw new ApiError(code, message, response.status);
    }

    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const json = await response.json();
      return (json.data !== undefined ? json.data : json) as T;
    }

    return (await response.text()) as unknown as T;
  } catch (err) {
    if (controller.signal.aborted && !signal?.aborted) {
      throw new ApiError("TIMEOUT", "Server javobi kechikdi. Takrorlashdan avval yozuv saqlanganini tekshiring.", 408);
    }
    throw err;
  } finally {
    clearTimeout(timeoutId);
  }
}

export interface ListRecordsParams {
  page?: number;
  limit?: number;
  q?: string;
  projectId?: string;
  accountId?: string;
  categoryId?: string;
  from?: string;
  to?: string;
}

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    apiRequest<Tokens>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  register: (payload: { email: string; password: string; name: string }) =>
    apiRequest<Tokens>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuth: true,
    }),
  logout: (sessionId: string) =>
    apiRequest<{ revoked: boolean }>(`/sessions/${sessionId}`, {
      method: "DELETE",
    }),
};

export const meApi = {
  get: () => apiRequest<Profile & { id: string; email: string }>("/me"),
  update: (payload: Omit<Profile, "id" | "email">) =>
    apiRequest<Profile & { id: string; email: string }>("/me", {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
};

export const reportsApi = {
  get: (params?: {
    date?: string;
    period?: "day" | "week" | "month" | "year";
    projectId?: string;
  }) => {
    const sp = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v) sp.set(k, v);
      });
    }
    const qs = sp.toString();
    return apiRequest<Report>(`/reports${qs ? `?${qs}` : ""}`);
  },
};

export const scheduleApi = {
  get: (date?: string) =>
    apiRequest<Schedule>(
      `/schedule${date ? `?date=${encodeURIComponent(date)}` : ""}`,
    ),
};

export const agentApi = {
  propose: (text: string, key: string) =>
    apiRequest<{ id: string; kind: "chat"; data: Record<string, unknown> }>(
      "/agent",
      {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: JSON.stringify({ text }),
      },
    ),
  confirm: (id: string) =>
    apiRequest<Record<string, unknown>>(`/agent/${id}/confirm`, {
      method: "POST",
    }),
};

export const recordsApi = {
  list: <K extends Kind>(kind: K, params?: ListRecordsParams) => {
    const sp = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== "") sp.set(k, String(v));
      });
    }
    const qs = sp.toString();
    return apiRequest<Item<K>[]>(`/records/${kind}${qs ? `?${qs}` : ""}`);
  },
  get: <K extends Kind>(kind: K, id: string) =>
    apiRequest<Item<K>>(`/records/${kind}/${id}`),
  create: <K extends Kind>(kind: K, payload: Input<K>) =>
    apiRequest<Item<K>>(`/records/${kind}`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: <K extends Kind>(kind: K, id: string, payload: Input<K>) =>
    apiRequest<Item<K>>(`/records/${kind}/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (kind: Kind, id: string) =>
    apiRequest<{ deleted: boolean }>(`/records/${kind}/${id}`, {
      method: "DELETE",
    }),
};
