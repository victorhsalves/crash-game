import { ApiError, UnauthorizedError } from "@/services/api/api-error";
import { clearSession } from "@/services/auth/auth.service";
import { syncServerClock } from "@/utils/server-clock";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

interface RequestOptions extends RequestInit {
  skipUnauthorizedHandler?: boolean;
}

async function request<T>(path: string, init: RequestOptions = {}): Promise<T> {
  const { skipUnauthorizedHandler = false, ...fetchInit } = init;
  const headers = new Headers(fetchInit.headers);

  if (fetchInit.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...fetchInit,
    credentials: "include",
    headers,
  });

  const serverDateHeader = response.headers.get("date");
  if (serverDateHeader) {
    syncServerClock(serverDateHeader);
  }

  if (response.status === 401) {
    const bodyText = await response.text().catch(() => "");
    if (!skipUnauthorizedHandler) {
      clearSession();
      unauthorizedHandler?.();
      throw new UnauthorizedError(bodyText || "Unauthorized");
    }
    throw new ApiError(bodyText || response.statusText, 401);
  }

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new ApiError(message || response.statusText, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export const apiClient = {
  get<T>(path: string, options?: RequestOptions): Promise<T> {
    return request<T>(path, options);
  },

  post<T>(path: string, body?: unknown, options?: RequestOptions): Promise<T> {
    return request<T>(path, {
      ...options,
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },
};
