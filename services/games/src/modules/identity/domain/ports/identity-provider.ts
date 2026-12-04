export const IDENTITY_PROVIDER = Symbol("IDENTITY_PROVIDER");

export interface IdentityUser {
  readonly id: string;
  readonly username: string;
  readonly email: string;
  readonly enabled: boolean;
  readonly emailVerified: boolean;
}

export interface CreateIdentityUserInput {
  readonly username: string;
  readonly email: string;
  readonly password: string;
}

export interface PasswordGrantResult {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresIn: number;
}

export interface IdentityProvider {
  findByEmail(email: string): Promise<IdentityUser | null>;
  findByUsername(username: string): Promise<IdentityUser | null>;
  createUser(input: CreateIdentityUserInput): Promise<IdentityUser>;
  markEmailVerified(userId: string): Promise<void>;
  resetPassword(userId: string, newPassword: string): Promise<void>;
  logoutUserSessions(userId: string): Promise<void>;
  passwordGrant(usernameOrEmail: string, password: string): Promise<PasswordGrantResult>;
  revokeRefreshToken(refreshToken: string): Promise<void>;
}
