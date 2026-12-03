import { ApiError, UnauthorizedError } from "@/services/api/api-error";
import { authService, clearSession } from "@/services/auth/auth.service";
import { syncServerClock } from "@/utils/server-clock";

const baseUrl = import.meta.env.VITE_API_BASE_URL;

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void): void {
  unauthorizedHandler = handler;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await authService.getAccessToken();
  const headers = new Headers(init.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers,
  });

  const serverDateHeader = response.headers.get("date");
  if (serverDateHeader) {
    syncServerClock(serverDateHeader);
  }

  if (response.status === 401) {
    clearSession();
    unauthorizedHandler?.();
    throw new UnauthorizedError();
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
  get<T>(path: string): Promise<T> {
    return request<T>(path);
  },

  post<T>(path: string, body?: unknown): Promise<T> {
    return request<T>(path, {
      method: "POST",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },
};
