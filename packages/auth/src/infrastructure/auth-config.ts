export interface AuthConfig {
  issuer: string;
  jwksUri: string;
  audience: string;
  authSecret: string;
  clientId: string;
  clientSecret: string;
  cookieSecure: boolean;
}

const DEV_FALLBACK_SECRET = "crash-game-local-dev-auth-secret-not-for-production";

export function buildAuthConfig(): AuthConfig {
  const issuer = process.env.KEYCLOAK_ISSUER;
  const audience = process.env.KEYCLOAK_AUDIENCE || "crash-game-frontend";

  if (!issuer) {
    throw new Error("KEYCLOAK_ISSUER is required to configure JWT authentication.");
  }

  const normalizedIssuer = issuer.replace(/\/+$/, "");
  const jwksUri =
    process.env.KEYCLOAK_JWKS_URI || `${normalizedIssuer}/protocol/openid-connect/certs`;

  const isProd = process.env.NODE_ENV === "production";
  const authSecret = process.env.AUTH_SECRET || (isProd ? "" : DEV_FALLBACK_SECRET);
  if (!authSecret) {
    throw new Error("AUTH_SECRET is required in production.");
  }

  const clientId = process.env.KEYCLOAK_CLIENT_ID || "crash-game-frontend";
  const clientSecret = process.env.KEYCLOAK_CLIENT_SECRET || "";
  const appUrl = process.env.APP_URL || "";
  const cookieSecure = isProd || appUrl.startsWith("https://");

  return {
    issuer: normalizedIssuer,
    jwksUri,
    audience,
    authSecret,
    clientId,
    clientSecret,
    cookieSecure,
  };
}
