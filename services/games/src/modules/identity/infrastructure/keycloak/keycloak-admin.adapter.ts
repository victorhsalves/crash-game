import { Injectable } from "@nestjs/common";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import type {
  CreateIdentityUserInput,
  IdentityProvider,
  IdentityUser,
  PasswordGrantResult,
} from "../../domain/ports/identity-provider";

const REQUEST_TIMEOUT_MS = 10_000;
const TOKEN_REFRESH_BUFFER_MS = 30_000;

interface KeycloakUserRepresentation {
  id: string;
  username: string;
  email?: string;
  enabled?: boolean;
  emailVerified?: boolean;
}

@Injectable()
export class KeycloakAdminAdapter implements IdentityProvider {
  private readonly issuer: string;
  private readonly adminBaseUrl: string;
  private readonly frontendClientId: string;
  private readonly frontendClientSecret: string;
  private readonly adminClientId: string;
  private readonly adminClientSecret: string;

  private cachedAdminToken: { token: string; expiresAt: number } | null = null;

  public constructor() {
    const issuer = (process.env.KEYCLOAK_ISSUER || "").replace(/\/+$/, "");
    if (!issuer) {
      throw new Error("KEYCLOAK_ISSUER is required for KeycloakAdminAdapter.");
    }
    this.issuer = issuer;
    this.adminBaseUrl = issuer.replace(/\/realms\/([^/]+)$/, "/admin/realms/$1");
    this.frontendClientId = process.env.KEYCLOAK_CLIENT_ID || "crash-game-frontend";
    this.frontendClientSecret = process.env.KEYCLOAK_CLIENT_SECRET || "";
    this.adminClientId = process.env.KEYCLOAK_ADMIN_CLIENT_ID || "crash-game-admin-api";
    this.adminClientSecret = process.env.KEYCLOAK_ADMIN_CLIENT_SECRET || "";

    if (process.env.NODE_ENV === "production") {
      if (!this.frontendClientSecret) {
        throw new Error("KEYCLOAK_CLIENT_SECRET is required in production.");
      }
      if (!this.adminClientSecret) {
        throw new Error("KEYCLOAK_ADMIN_CLIENT_SECRET is required in production.");
      }
    }
  }

  public async passwordGrant(usernameOrEmail: string, password: string): Promise<PasswordGrantResult> {
    const body = new URLSearchParams({
      grant_type: "password",
      client_id: this.frontendClientId,
      client_secret: this.frontendClientSecret,
      username: usernameOrEmail,
      password,
      scope: "openid profile email",
    });

    let response: Response;
    try {
      response = await this.fetchWithTimeout(`${this.issuer}/protocol/openid-connect/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
    } catch {
      throw IdentityErrors.unavailable();
    }

    if (!response.ok) {
      const errorBody = (await response.json().catch(() => ({}))) as {
        error?: string;
        error_description?: string;
      };
      const desc = (errorBody.error_description || "").toLowerCase();
      if (desc.includes("not fully set up")) {
        throw IdentityErrors.emailNotVerified();
      }
      if (response.status >= 500) {
        throw IdentityErrors.unavailable();
      }
      throw IdentityErrors.invalidCredentials();
    }

    const data = (await response.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
    };

    if (!data.access_token || !data.refresh_token || typeof data.expires_in !== "number") {
      throw IdentityErrors.unavailable();
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresIn: data.expires_in,
    };
  }

  public async revokeRefreshToken(refreshToken: string): Promise<void> {
    const body = new URLSearchParams({
      client_id: this.frontendClientId,
      client_secret: this.frontendClientSecret,
      refresh_token: refreshToken,
    });

    await this.fetchWithTimeout(`${this.issuer}/protocol/openid-connect/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
  }

  public async findByEmail(email: string): Promise<IdentityUser | null> {
    const params = new URLSearchParams({ email, exact: "true" });
    const response = await this.adminFetch(`/users?${params.toString()}`);
    if (!response.ok) {
      throw IdentityErrors.unavailable();
    }
    const users = (await response.json()) as KeycloakUserRepresentation[];
    const match = users.find((u) => (u.email || "").toLowerCase() === email.toLowerCase());
    return match ? this.toIdentityUser(match) : null;
  }

  public async findByUsername(username: string): Promise<IdentityUser | null> {
    const params = new URLSearchParams({ username, exact: "true" });
    const response = await this.adminFetch(`/users?${params.toString()}`);
    if (!response.ok) {
      throw IdentityErrors.unavailable();
    }
    const users = (await response.json()) as KeycloakUserRepresentation[];
    const match = users.find((u) => u.username.toLowerCase() === username.toLowerCase());
    return match ? this.toIdentityUser(match) : null;
  }

  public async createUser(input: CreateIdentityUserInput): Promise<IdentityUser> {
    const response = await this.adminFetch("/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        username: input.username,
        email: input.email,
        firstName: input.username,
        lastName: "Player",
        enabled: true,
        emailVerified: false,
        credentials: [
          {
            type: "password",
            value: input.password,
            temporary: false,
          },
        ],
      }),
    });

    if (response.status === 400) {
      throw IdentityErrors.weakPassword();
    }
    if (response.status === 409) {
      throw IdentityErrors.emailTaken();
    }
    if (!response.ok) {
      throw IdentityErrors.unavailable();
    }

    const location = response.headers.get("location") || "";
    const idFromHeader = location.split("/").pop();
    if (idFromHeader) {
      return {
        id: idFromHeader,
        username: input.username,
        email: input.email,
        enabled: true,
        emailVerified: false,
      };
    }

    const found = await this.findByEmail(input.email);
    if (!found) {
      throw IdentityErrors.unavailable();
    }
    return found;
  }

  public async markEmailVerified(userId: string): Promise<void> {
    const response = await this.adminFetch(`/users/${encodeURIComponent(userId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ emailVerified: true, enabled: true }),
    });
    if (!response.ok) {
      throw IdentityErrors.unavailable();
    }
  }

  public async resetPassword(userId: string, newPassword: string): Promise<void> {
    const response = await this.adminFetch(`/users/${encodeURIComponent(userId)}/reset-password`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "password",
        value: newPassword,
        temporary: false,
      }),
    });

    if (response.status === 400) {
      throw IdentityErrors.weakPassword();
    }
    if (!response.ok) {
      throw IdentityErrors.unavailable();
    }
  }

  public async logoutUserSessions(userId: string): Promise<void> {
    await this.adminFetch(`/users/${encodeURIComponent(userId)}/logout`, {
      method: "POST",
    });
  }

  private async getAdminAccessToken(): Promise<string> {
    if (
      this.cachedAdminToken &&
      Date.now() < this.cachedAdminToken.expiresAt - TOKEN_REFRESH_BUFFER_MS
    ) {
      return this.cachedAdminToken.token;
    }

    const body = new URLSearchParams({
      grant_type: "client_credentials",
      client_id: this.adminClientId,
      client_secret: this.adminClientSecret,
    });

    let response: Response;
    try {
      response = await this.fetchWithTimeout(`${this.issuer}/protocol/openid-connect/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
    } catch {
      throw IdentityErrors.unavailable();
    }

    if (!response.ok) {
      throw IdentityErrors.unavailable();
    }

    const data = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!data.access_token || typeof data.expires_in !== "number") {
      throw IdentityErrors.unavailable();
    }

    this.cachedAdminToken = {
      token: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000,
    };
    return data.access_token;
  }

  private async adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const token = await this.getAdminAccessToken();
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${token}`);

    try {
      return await this.fetchWithTimeout(`${this.adminBaseUrl}${path}`, {
        ...init,
        headers,
      });
    } catch {
      throw IdentityErrors.unavailable();
    }
  }

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timeout);
    }
  }

  private toIdentityUser(raw: KeycloakUserRepresentation): IdentityUser {
    return {
      id: raw.id,
      username: raw.username,
      email: raw.email || "",
      enabled: raw.enabled ?? true,
      emailVerified: raw.emailVerified ?? false,
    };
  }
}
