import { Inject, Injectable } from "@nestjs/common";
import { APP_URL_TOKEN } from "../../domain/ports/app-url";
import { IDENTITY_PROVIDER, type IdentityProvider } from "../../domain/ports/identity-provider";
import {
  IDENTITY_TOKEN_REPOSITORY,
  type IdentityTokenRepository,
} from "../../domain/ports/identity-token.repository";
import { MAILER, type Mailer } from "../../domain/ports/mailer";
import { generateIdentityToken } from "../../domain/token-crypto";

const VERIFY_TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

@Injectable()
export class ResendVerificationUseCase {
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
    if (!user || !user.enabled || user.emailVerified) {
      return;
    }

    await this.tokens.invalidatePending(email, "verify_email");
    const { raw, hash } = generateIdentityToken();
    await this.tokens.create({
      type: "verify_email",
      email,
      payload: { userId: user.id, username: user.username },
      tokenHash: hash,
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    });

    try {
      await this.mailer.sendVerificationEmail({
        email,
        username: user.username,
        verifyUrl: `${this.appUrl}/verify-email?token=${encodeURIComponent(raw)}`,
      });
    } catch {
      // Response stays generic to avoid leaking account existence.
    }
  }
}
