import { getTelegramInitData, getTelegramUser, notifyTap } from "./telegram";

export interface MeResponse {
  user: {
    id: number;
    first_name: string;
    last_name?: string;
    username?: string;
    language_code?: string;
    is_premium?: boolean;
  };
  isPaid: boolean;
  mode: string;
}

export interface QueryResponse {
  result: string;
  source: string;
  createdAt: string;
}

interface ApiErrorPayload {
  error?: string;
  code?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");

  if (init.body) {
    headers.set("Content-Type", "application/json");
  }

  const initData = getTelegramInitData();
  if (initData) {
    headers.set("X-Telegram-Init-Data", initData);
  }

  const response = await fetch(path, { ...init, headers });
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json") ? await response.json() : null;

  if (!response.ok) {
    const errorPayload = payload as ApiErrorPayload | null;
    throw new ApiError(errorPayload?.error ?? `HTTP ${response.status}`, response.status, errorPayload?.code);
  }

  return payload as T;
}

function frontendMockMe(): MeResponse {
  return {
    user: getTelegramUser(),
    isPaid: true,
    mode: "frontend-dev-mock"
  };
}

function shouldUseFrontendMock(caught: unknown) {
  return import.meta.env.DEV && (caught instanceof TypeError || caught instanceof ApiError);
}

export async function getMe(): Promise<MeResponse> {
  try {
    return await apiFetch<MeResponse>("/api/me");
  } catch (caught) {
    if (shouldUseFrontendMock(caught)) {
      return frontendMockMe();
    }
    throw caught;
  }
}

export async function queryService(query: string): Promise<QueryResponse> {
  try {
    return await apiFetch<QueryResponse>("/api/query", {
      method: "POST",
      body: JSON.stringify({ query })
    });
  } catch (caught) {
    if (shouldUseFrontendMock(caught)) {
      return {
        result: `本地前端响应：已收到查询「${query}」。部署到 Cloudflare Pages 后会走 /api/query。`,
        source: "local-frontend",
        createdAt: new Date().toISOString()
      };
    }
    throw caught;
  }
}

export async function startMockPayment(): Promise<MeResponse> {
  notifyTap();

  try {
    return await apiFetch<MeResponse>("/api/pay", { method: "POST", body: JSON.stringify({ plan: "mvp" }) });
  } catch (caught) {
    if (shouldUseFrontendMock(caught)) {
      return frontendMockMe();
    }
    throw caught;
  }
}
