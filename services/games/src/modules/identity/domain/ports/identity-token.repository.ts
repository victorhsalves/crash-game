export const IDENTITY_TOKEN_REPOSITORY = Symbol("IDENTITY_TOKEN_REPOSITORY");

export type IdentityTokenType = "verify_email" | "password_reset";

export interface IdentityTokenRecord {
  readonly id: string;
  readonly type: IdentityTokenType;
  readonly email: string;
  readonly payload: Record<string, unknown>;
  readonly tokenHash: string;
  readonly expiresAt: Date;
  readonly usedAt: Date | null;
  readonly createdAt: Date;
}

export interface CreateIdentityTokenInput {
  readonly type: IdentityTokenType;
  readonly email: string;
  readonly payload: Record<string, unknown>;
  readonly tokenHash: string;
  readonly expiresAt: Date;
}

export interface IdentityTokenRepository {
  create(input: CreateIdentityTokenInput): Promise<IdentityTokenRecord>;
  invalidatePending(email: string, type: IdentityTokenType): Promise<void>;
  consumeByHash(tokenHash: string, type: IdentityTokenType): Promise<IdentityTokenRecord | null>;
}
