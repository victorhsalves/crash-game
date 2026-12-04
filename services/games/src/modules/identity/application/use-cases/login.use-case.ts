import { Inject, Injectable } from "@nestjs/common";
import { TELEMETRY, type Telemetry } from "@crash/telemetry";
import { IdentityErrors } from "../../domain/errors/identity.errors";
import {
  IDENTITY_PROVIDER,
  type IdentityProvider,
  type PasswordGrantResult,
} from "../../domain/ports/identity-provider";

export interface LoginInput {
  readonly email: string;
  readonly password: string;
}

@Injectable()
export class LoginUseCase {
  public constructor(
    @Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider,
    @Inject(TELEMETRY) private readonly telemetry: Telemetry,
  ) {}

  public async execute(input: LoginInput): Promise<PasswordGrantResult> {
    const identifier = input.email.trim().toLowerCase();
    const password = input.password;

    if (!identifier || identifier.length > 254 || !password || password.length > 128) {
      this.telemetry.businessEvent("auth.login", "failure");
      throw IdentityErrors.invalidCredentials();
    }

    try {
      const tokens = await this.identityProvider.passwordGrant(identifier, password);
      this.telemetry.businessEvent("auth.login", "success");
      return tokens;
    } catch (error) {
      this.telemetry.businessEvent("auth.login", "failure");
      throw error;
    }
  }
}
