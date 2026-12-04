import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ForgotPasswordUseCase } from "./application/use-cases/forgot-password.use-case";
import { LoginUseCase } from "./application/use-cases/login.use-case";
import { LogoutUseCase } from "./application/use-cases/logout.use-case";
import { RegisterPlayerUseCase } from "./application/use-cases/register-player.use-case";
import { ResendVerificationUseCase } from "./application/use-cases/resend-verification.use-case";
import { ResetPasswordUseCase } from "./application/use-cases/reset-password.use-case";
import { VerifyEmailUseCase } from "./application/use-cases/verify-email.use-case";
import { APP_URL_TOKEN } from "./domain/ports/app-url";
import { IDENTITY_PROVIDER } from "./domain/ports/identity-provider";
import { IDENTITY_TOKEN_REPOSITORY } from "./domain/ports/identity-token.repository";
import { MAILER } from "./domain/ports/mailer";
import { KeycloakAdminAdapter } from "./infrastructure/keycloak/keycloak-admin.adapter";
import { NodemailerMailerAdapter } from "./infrastructure/mail/nodemailer-mailer.adapter";
import { IdentityTokenOrmEntity } from "./infrastructure/persistence/identity-token.orm-entity";
import { TypeOrmIdentityTokenRepository } from "./infrastructure/persistence/typeorm-identity-token.repository";
import { IdentityController } from "./presentation/http/identity.controller";
import { SessionController } from "./presentation/http/session.controller";

@Module({
  imports: [TypeOrmModule.forFeature([IdentityTokenOrmEntity])],
  controllers: [SessionController, IdentityController],
  providers: [
    {
      provide: APP_URL_TOKEN,
      useFactory: () => {
        const raw = (process.env.APP_URL || process.env.PUBLIC_URL || "http://localhost:5173").replace(
          /\/+$/,
          "",
        );
        if (process.env.NODE_ENV === "production" && !raw.startsWith("https://")) {
          throw new Error("APP_URL must start with https:// in production.");
        }
        return raw;
      },
    },
    KeycloakAdminAdapter,
    { provide: IDENTITY_PROVIDER, useExisting: KeycloakAdminAdapter },
    NodemailerMailerAdapter,
    { provide: MAILER, useExisting: NodemailerMailerAdapter },
    TypeOrmIdentityTokenRepository,
    { provide: IDENTITY_TOKEN_REPOSITORY, useExisting: TypeOrmIdentityTokenRepository },
    LoginUseCase,
    LogoutUseCase,
    RegisterPlayerUseCase,
    VerifyEmailUseCase,
    ResendVerificationUseCase,
    ForgotPasswordUseCase,
    ResetPasswordUseCase,
  ],
})
export class IdentityModule {}
