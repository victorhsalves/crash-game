import type { IncomingMessage, ServerResponse } from "node:http";
import { buildAuthConfig } from "./auth-config";
import {
  buildClearSessionCookie,
  buildSessionSetCookie,
  extractSessionFromCookieHeader,
  sealSession,
} from "./session-cookie";

const REFRESH_WINDOW_MS = 60_000;
const REFRESH_TIMEOUT_MS = 10_000;

export type SessionRequest = IncomingMessage & {
  sessionAccessToken?: string;
  sessionRefreshToken?: string;
};

function appendSetCookie(res: ServerResponse, cookieValue: string): void {
  const existing = res.getHeader("Set-Cookie");
  if (!existing) {
    res.setHeader("Set-Cookie", cookieValue);
    return;
  }
  if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing.map(String), cookieValue]);
    return;
  }
  res.setHeader("Set-Cookie", [String(existing), cookieValue]);
}

async function refreshAccessToken(
  issuer: string,
  clientId: string,
  clientSecret: string,
  refreshToken: string,
): Promise<{ accessToken: string; refreshToken: string; expiresAt: number } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REFRESH_TIMEOUT_MS);

  try {
    const body = new URLSearchParams({
      grant_type: "refresh_token",
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    });

    const response = await fetch(`${issuer}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };

    if (!data.access_token || typeof data.expires_in !== "number") {
      return null;
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token || refreshToken,
      expiresAt: Date.now() + data.expires_in * 1000,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function sessionRefreshMiddleware() {
  const config = buildAuthConfig();

  return (req: SessionRequest, res: ServerResponse, next: () => void): void => {
    const session = extractSessionFromCookieHeader(req.headers.cookie, config.authSecret);
    if (!session) {
      next();
      return;
    }

    req.sessionRefreshToken = session.refreshToken;

    if (Date.now() < session.expiresAt - REFRESH_WINDOW_MS) {
      req.sessionAccessToken = session.accessToken;
      next();
      return;
    }

    if (!config.clientSecret) {
      if (Date.now() < session.expiresAt) {
        req.sessionAccessToken = session.accessToken;
      }
      next();
      return;
    }

    void refreshAccessToken(
      config.issuer,
      config.clientId,
      config.clientSecret,
      session.refreshToken,
    )
      .then((refreshed) => {
        if (!refreshed) {
          appendSetCookie(res, buildClearSessionCookie(config.cookieSecure));
          req.sessionRefreshToken = undefined;
          next();
          return;
        }

        const sealed = sealSession(refreshed, config.authSecret);
        appendSetCookie(res, buildSessionSetCookie(sealed, config.cookieSecure));
        req.sessionAccessToken = refreshed.accessToken;
        req.sessionRefreshToken = refreshed.refreshToken;
        next();
      })
      .catch(() => {
        next();
      });
  };
}
