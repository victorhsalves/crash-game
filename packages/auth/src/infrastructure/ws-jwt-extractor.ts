import { buildAuthConfig } from "./auth-config";
import { extractSessionFromCookieHeader } from "./session-cookie";

export interface SocketHandshakeLike {
  readonly auth?: {
    readonly token?: unknown;
  };
  readonly headers?: {
    readonly cookie?: string;
  };
}

export function extractBearerTokenFromHandshake(handshake: SocketHandshakeLike): string | null {
  const token = handshake.auth?.token;

  if (typeof token === "string" && token.trim().length > 0) {
    return token;
  }

  const cookieHeader = handshake.headers?.cookie;
  if (typeof cookieHeader === "string" && cookieHeader.length > 0) {
    try {
      const config = buildAuthConfig();
      const session = extractSessionFromCookieHeader(cookieHeader, config.authSecret);
      if (session?.accessToken) {
        return session.accessToken;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function createAuthorizationRequest(handshake: SocketHandshakeLike): {
  headers: { authorization: string };
} {
  const token = extractBearerTokenFromHandshake(handshake);

  return {
    headers: {
      authorization: token !== null ? `Bearer ${token}` : "",
    },
  };
}
