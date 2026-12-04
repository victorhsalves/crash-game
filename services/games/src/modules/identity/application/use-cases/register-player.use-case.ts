import { Inject, Injectable } from "@nestjs/common";
import { TELEMETRY, type Telemetry } from "@crash/telemetry";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import { APP_URL_TOKEN } from "../../domain/ports/app-url";
import { IDENTITY_PROVIDER, type IdentityProvider } from "../../domain/ports/identity-provider";
import {
  IDENTITY_TOKEN_REPOSITORY,
  type IdentityTokenRepository,
} from "../../domain/ports/identity-token.repository";
import { MAILER, type Mailer } from "../../domain/ports/mailer";
import { generateIdentityToken } from "../../domain/token-crypto";

const VERIFY_TOKEN_TTL_MS = 48 * 60 * 60 * 1000;

export interface RegisterPlayerInput {
  readonly username: string;
  readonly email: string;
  readonly password: string;
}

@Injectable()
export class RegisterPlayerUseCase {
  public constructor(
    @Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider,
    @Inject(IDENTITY_TOKEN_REPOSITORY) private readonly tokens: IdentityTokenRepository,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(APP_URL_TOKEN) private readonly appUrl: string,
    @Inject(TELEMETRY) private readonly telemetry: Telemetry,
  ) {}

  public async execute(input: RegisterPlayerInput): Promise<void> {
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();
    const password = input.password;

    const existingByEmail = await this.identityProvider.findByEmail(email);
    if (existingByEmail) {
      // Framework standard: never alter password of an existing account.
      try {
        await this.mailer.sendExistingAccountRegistrationEmail({
          email,
          forgotPasswordUrl: `${this.appUrl}/forgot-password`,
        });
      } catch {
        // Keep response generic to avoid leaking account existence.
      }
      return;
    }

    const existingByUsername = await this.identityProvider.findByUsername(username);
    if (existingByUsername) {
      this.telemetry.businessEvent("identity.registered", "failure");
      throw IdentityErrors.usernameTaken();
    }

    const created = await this.identityProvider.createUser({
      username,
      email,
      password,
    });

    await this.tokens.invalidatePending(email, "verify_email");
    const { raw, hash } = generateIdentityToken();
    await this.tokens.create({
      type: "verify_email",
      email,
      payload: { userId: created.id, username: created.username },
      tokenHash: hash,
      expiresAt: new Date(Date.now() + VERIFY_TOKEN_TTL_MS),
    });

    try {
      await this.mailer.sendVerificationEmail({
        email,
        username: created.username,
        verifyUrl: `${this.appUrl}/verify-email?token=${encodeURIComponent(raw)}`,
      });
    } catch {
      this.telemetry.businessEvent("identity.registered", "failure");
      throw IdentityErrors.mailFailed();
    }

    this.telemetry.businessEvent("identity.registered", "success");
  }
}
