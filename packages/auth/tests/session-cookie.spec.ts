import { describe, expect, it } from "bun:test";
import {
  buildClearSessionCookie,
  buildSessionSetCookie,
  extractSessionFromCookieHeader,
  sealSession,
  unsealSession,
} from "../src/infrastructure/session-cookie";

describe("session-cookie", () => {
  const secret = "test-secret-for-unit-tests-only";
  const payload = {
    accessToken: "header.payload.signature",
    refreshToken: "refresh-token-value",
    expiresAt: Date.now() + 300_000,
  };

  it("seals and unseals a session payload", () => {
    const sealed = sealSession(payload, secret);
    expect(sealed).not.toContain(payload.accessToken);
    expect(unsealSession(sealed, secret)).toEqual(payload);
  });

  it("rejects tampered tokens or wrong secret", () => {
    const sealed = sealSession(payload, secret);
    expect(unsealSession(sealed, "wrong-secret")).toBeNull();
    expect(unsealSession(`${sealed}x`, secret)).toBeNull();
  });

  it("extracts session from a Cookie header", () => {
    const sealed = sealSession(payload, secret);
    const extracted = extractSessionFromCookieHeader(`other=1; crash_session=${sealed}; foo=bar`, secret);
    expect(extracted).toEqual(payload);
  });

  it("builds HttpOnly cookies with Secure flag when enabled", () => {
    expect(buildSessionSetCookie("abc", true)).toContain("HttpOnly; SameSite=Lax; Max-Age=36000; Secure");
    expect(buildSessionSetCookie("abc", false)).not.toContain("Secure");
    expect(buildClearSessionCookie(true)).toContain("Max-Age=0; Secure");
  });
});
