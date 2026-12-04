import { Inject, Injectable } from "@nestjs/common";
import { TELEMETRY, type Telemetry } from "@crash/telemetry";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import { IDENTITY_PROVIDER, type IdentityProvider } from "../../domain/ports/identity-provider";
import {
  IDENTITY_TOKEN_REPOSITORY,
  type IdentityTokenRepository,
} from "../../domain/ports/identity-token.repository";
import { hashIdentityToken } from "../../domain/token-crypto";

@Injectable()
export class VerifyEmailUseCase {
  public constructor(
    @Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider,
    @Inject(IDENTITY_TOKEN_REPOSITORY) private readonly tokens: IdentityTokenRepository,
    @Inject(TELEMETRY) private readonly telemetry: Telemetry,
  ) {}

  public async execute(rawToken: string): Promise<void> {
    const trimmed = rawToken.trim();
    if (!trimmed) {
      throw IdentityErrors.invalidToken();
    }

    const record = await this.tokens.consumeByHash(hashIdentityToken(trimmed), "verify_email");
    if (!record) {
      this.telemetry.businessEvent("identity.email_verified", "failure");
      throw IdentityErrors.invalidToken();
    }

    const user = await this.identityProvider.findByEmail(record.email);
    if (!user) {
      throw IdentityErrors.invalidToken();
    }

    if (!user.emailVerified) {
      await this.identityProvider.markEmailVerified(user.id);
    }

    this.telemetry.businessEvent("identity.email_verified", "success");
  }
}
