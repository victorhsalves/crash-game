import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { passportJwtSecret } from "jwks-rsa";
import { ExtractJwt, Strategy } from "passport-jwt";
import type { AuthenticatedUser } from "../application/authenticated-user.interface";
import { buildAuthConfig } from "./auth-config";
import { extractSessionFromCookieHeader } from "./session-cookie";
import type { SessionRequest } from "./session-refresh.middleware";

interface KeycloakJwtPayload {
  sub?: string;
  preferred_username?: string;
  email?: string;
  name?: string;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, "jwt") {
  public constructor() {
    const config = buildAuthConfig();
    const fromBearer = ExtractJwt.fromAuthHeaderAsBearerToken();

    super({
      jwtFromRequest: (req: SessionRequest) => {
        const bearer = fromBearer(req);
        if (bearer) {
          return bearer;
        }
        if (req.sessionAccessToken) {
          return req.sessionAccessToken;
        }
        const session = extractSessionFromCookieHeader(req.headers?.cookie, config.authSecret);
        return session?.accessToken ?? null;
      },
      ignoreExpiration: false,
      algorithms: ["RS256"],
      issuer: config.issuer,
      audience: config.audience,
      secretOrKeyProvider: passportJwtSecret({
        cache: true,
        rateLimit: true,
        jwksRequestsPerMinute: 10,
        jwksUri: config.jwksUri,
      }),
    });
  }

  public validate(payload: KeycloakJwtPayload): AuthenticatedUser {
    if (!payload.sub) {
      throw new UnauthorizedException("Token is missing required claims.");
    }

    return {
      id: payload.sub,
      username: payload.preferred_username || payload.name || payload.email || payload.sub,
      email: payload.email,
    };
  }
}
