import { Body, Controller, HttpCode, HttpStatus, Post, Req } from "@nestjs/common";
import { isSameOriginMutation, type SessionRequest } from "@crash/auth";
import { ForgotPasswordUseCase } from "../../application/use-cases/forgot-password.use-case";
import { RegisterPlayerUseCase } from "../../application/use-cases/register-player.use-case";
import { ResendVerificationUseCase } from "../../application/use-cases/resend-verification.use-case";
import { ResetPasswordUseCase } from "../../application/use-cases/reset-password.use-case";
import { VerifyEmailUseCase } from "../../application/use-cases/verify-email.use-case";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import {
  EmailOnlyDto,
  RegisterPlayerDto,
  ResetPasswordDto,
  VerifyEmailDto,
} from "./identity.dtos";

function allowedOrigins(): string[] {
  const list = [process.env.APP_URL, process.env.PUBLIC_URL, process.env.WEB_ORIGIN].filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );
  if (process.env.NODE_ENV !== "production") {
    list.push("http://localhost:3000", "http://localhost:5173");
  }
  return list;
}

@Controller("identity")
export class IdentityController {
  public constructor(
    private readonly registerPlayer: RegisterPlayerUseCase,
    private readonly verifyEmail: VerifyEmailUseCase,
    private readonly resendVerification: ResendVerificationUseCase,
    private readonly forgotPassword: ForgotPasswordUseCase,
    private readonly resetPassword: ResetPasswordUseCase,
  ) {}

  @Post("register")
  @HttpCode(HttpStatus.ACCEPTED)
  public async register(
    @Body() body: RegisterPlayerDto,
    @Req() req: SessionRequest,
  ): Promise<{ message: string }> {
    this.assertOrigin(req);
    await this.registerPlayer.execute(body);
    return {
      message: "Se os dados forem validos, enviaremos um link de confirmacao para o seu e-mail.",
    };
  }

  @Post("verify-email")
  @HttpCode(HttpStatus.OK)
  public async verify(
    @Body() body: VerifyEmailDto,
    @Req() req: SessionRequest,
  ): Promise<{ message: string }> {
    this.assertOrigin(req);
    await this.verifyEmail.execute(body.token);
    return { message: "E-mail confirmado com sucesso. Voce ja pode entrar." };
  }

  @Post("resend-verification")
  @HttpCode(HttpStatus.ACCEPTED)
  public async resend(
    @Body() body: EmailOnlyDto,
    @Req() req: SessionRequest,
  ): Promise<{ message: string }> {
    this.assertOrigin(req);
    await this.resendVerification.execute(body.email);
    return {
      message: "Se houver um cadastro pendente para este e-mail, um novo link sera enviado.",
    };
  }

  @Post("forgot-password")
  @HttpCode(HttpStatus.ACCEPTED)
  public async forgot(
    @Body() body: EmailOnlyDto,
    @Req() req: SessionRequest,
  ): Promise<{ message: string }> {
    this.assertOrigin(req);
    await this.forgotPassword.execute(body.email);
    return {
      message: "Se o e-mail estiver cadastrado e confirmado, enviaremos instrucoes de redefinicao.",
    };
  }

  @Post("reset-password")
  @HttpCode(HttpStatus.OK)
  public async reset(
    @Body() body: ResetPasswordDto,
    @Req() req: SessionRequest,
  ): Promise<{ message: string }> {
    this.assertOrigin(req);
    await this.resetPassword.execute(body);
    return { message: "Senha redefinida com sucesso. Faca login com a nova senha." };
  }

  private assertOrigin(req: SessionRequest): void {
    if (!isSameOriginMutation(req, allowedOrigins())) {
      throw IdentityErrors.forbiddenOrigin();
    }
  }
}
