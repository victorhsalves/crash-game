import { Inject, Injectable, Logger } from "@nestjs/common";
import { APP_URL_TOKEN } from "../../domain/ports/app-url";
import { IDENTITY_PROVIDER, type IdentityProvider } from "../../domain/ports/identity-provider";
import {
  IDENTITY_TOKEN_REPOSITORY,
  type IdentityTokenRepository,
} from "../../domain/ports/identity-token.repository";
import { MAILER, type Mailer } from "../../domain/ports/mailer";
import { generateIdentityToken } from "../../domain/token-crypto";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;

@Injectable()
export class ForgotPasswordUseCase {
  private readonly logger = new Logger(ForgotPasswordUseCase.name);

  public constructor(
    @Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider,
    @Inject(IDENTITY_TOKEN_REPOSITORY) private readonly tokens: IdentityTokenRepository,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(APP_URL_TOKEN) private readonly appUrl: string,
  ) {}

  public async execute(rawEmail: string): Promise<void> {
    const email = rawEmail.trim().toLowerCase();
    if (!email) {
      return;
    }

    const user = await this.identityProvider.findByEmail(email);
    if (!user || !user.enabled || !user.emailVerified) {
      return;
    }

    await this.tokens.invalidatePending(email, "password_reset");
    const { raw, hash } = generateIdentityToken();
    await this.tokens.create({
      type: "password_reset",
      email,
      payload: { userId: user.id },
      tokenHash: hash,
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });

    try {
      await this.mailer.sendPasswordResetEmail({
        email,
        username: user.username,
        resetUrl: `${this.appUrl}/reset-password?token=${encodeURIComponent(raw)}`,
      });
    } catch (error) {
      // Framework standard: never return 500 on forgot-password; log and return generic 202.
      this.logger.error(
        `Failed to send password reset email: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
