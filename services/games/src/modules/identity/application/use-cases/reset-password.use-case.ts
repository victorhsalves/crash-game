import { Inject, Injectable } from "@nestjs/common";
import { TELEMETRY, type Telemetry } from "@crash/telemetry";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import { IDENTITY_PROVIDER, type IdentityProvider } from "../../domain/ports/identity-provider";
import {
  IDENTITY_TOKEN_REPOSITORY,
  type IdentityTokenRepository,
} from "../../domain/ports/identity-token.repository";
import { hashIdentityToken } from "../../domain/token-crypto";

export interface ResetPasswordInput {
  readonly token: string;
  readonly password: string;
}

@Injectable()
export class ResetPasswordUseCase {
  public constructor(
    @Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider,
    @Inject(IDENTITY_TOKEN_REPOSITORY) private readonly tokens: IdentityTokenRepository,
    @Inject(TELEMETRY) private readonly telemetry: Telemetry,
  ) {}

  public async execute(input: ResetPasswordInput): Promise<void> {
    const trimmed = input.token.trim();
    if (!trimmed) {
      throw IdentityErrors.invalidToken();
    }

    const record = await this.tokens.consumeByHash(hashIdentityToken(trimmed), "password_reset");
    if (!record) {
      this.telemetry.businessEvent("identity.password_reset", "failure");
      throw IdentityErrors.invalidToken();
    }

    const user = await this.identityProvider.findByEmail(record.email);
    if (!user) {
      throw IdentityErrors.invalidToken();
    }

    await this.identityProvider.resetPassword(user.id, input.password);
    await this.identityProvider.logoutUserSessions(user.id);
    this.telemetry.businessEvent("identity.password_reset", "success");
  }
}
