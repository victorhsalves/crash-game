import type { IncomingMessage } from "node:http";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isSameOriginMutation(req: IncomingMessage, allowedOrigins: readonly string[]): boolean {
  const method = (req.method ?? "GET").toUpperCase();
  if (!MUTATING_METHODS.has(method)) {
    return true;
  }

  const origin = req.headers.origin;
  if (!origin) {
    // Non-browser clients (curl/e2e) or same-origin requests without Origin
    return process.env.NODE_ENV !== "production";
  }

  const normalized = origin.replace(/\/+$/, "").toLowerCase();
  if (allowedOrigins.some((allowed) => allowed.replace(/\/+$/, "").toLowerCase() === normalized)) {
    return true;
  }

  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  const proto = req.headers["x-forwarded-proto"] ?? "http";
  if (typeof host === "string" && typeof proto === "string") {
    const expected = `${proto}://${host}`.toLowerCase();
    if (normalized === expected) {
      return true;
    }
  }

  return false;
}
