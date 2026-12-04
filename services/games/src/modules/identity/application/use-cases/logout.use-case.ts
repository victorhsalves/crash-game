import { Inject, Injectable } from "@nestjs/common";
import { IDENTITY_PROVIDER, type IdentityProvider } from "../../domain/ports/identity-provider";

@Injectable()
export class LogoutUseCase {
  public constructor(
    @Inject(IDENTITY_PROVIDER) private readonly identityProvider: IdentityProvider,
  ) {}

  public async execute(refreshToken: string | undefined): Promise<void> {
    if (!refreshToken) {
      return;
    }
    try {
      await this.identityProvider.revokeRefreshToken(refreshToken);
    } catch {
      // Failure revoking in Keycloak is ignored: user always logs out locally.
    }
  }
}
