import type { ServerResponse } from "node:http";
import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res } from "@nestjs/common";
import {
  buildAuthConfig,
  buildClearSessionCookie,
  buildSessionSetCookie,
  isSameOriginMutation,
  sealSession,
  type SessionRequest,
} from "@crash/auth";
import { LoginUseCase } from "../../application/use-cases/login.use-case";
import { LogoutUseCase } from "../../application/use-cases/logout.use-case";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import { LoginDto } from "./identity.dtos";

function allowedOrigins(): string[] {
  const list = [process.env.APP_URL, process.env.PUBLIC_URL, process.env.WEB_ORIGIN].filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );
  if (process.env.NODE_ENV !== "production") {
    list.push("http://localhost:3000", "http://localhost:5173");
  }
  return list;
}

@Controller("auth")
export class SessionController {
  public constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly logoutUseCase: LogoutUseCase,
  ) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  public async login(
    @Body() body: LoginDto,
    @Req() req: SessionRequest,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<{ ok: true }> {
    if (!isSameOriginMutation(req, allowedOrigins())) {
      throw IdentityErrors.forbiddenOrigin();
    }

    const tokens = await this.loginUseCase.execute({
      email: body.email,
      password: body.password,
    });

    const config = buildAuthConfig();
    const sealed = sealSession(
      {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiresAt: Date.now() + tokens.expiresIn * 1000,
      },
      config.authSecret,
    );

    res.setHeader("Set-Cookie", buildSessionSetCookie(sealed, config.cookieSecure));
    return { ok: true };
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  public async logout(
    @Req() req: SessionRequest,
    @Res({ passthrough: true }) res: ServerResponse,
  ): Promise<void> {
    if (!isSameOriginMutation(req, allowedOrigins())) {
      throw IdentityErrors.forbiddenOrigin();
    }

    await this.logoutUseCase.execute(req.sessionRefreshToken);
    const config = buildAuthConfig();
    res.setHeader("Set-Cookie", buildClearSessionCookie(config.cookieSecure));
  }
}
