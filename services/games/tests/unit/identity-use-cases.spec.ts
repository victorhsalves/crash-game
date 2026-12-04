import "reflect-metadata";
import { describe, expect, it } from "bun:test";
import type { BusinessOutcome, Telemetry } from "@crash/telemetry";
import { ForgotPasswordUseCase } from "../../src/modules/identity/application/use-cases/forgot-password.use-case";
import { RegisterPlayerUseCase } from "../../src/modules/identity/application/use-cases/register-player.use-case";
import { ResetPasswordUseCase } from "../../src/modules/identity/application/use-cases/reset-password.use-case";
import { VerifyEmailUseCase } from "../../src/modules/identity/application/use-cases/verify-email.use-case";
import type {
  CreateIdentityUserInput,
  IdentityProvider,
  IdentityUser,
  PasswordGrantResult,
} from "../../src/modules/identity/domain/ports/identity-provider";
import type {
  CreateIdentityTokenInput,
  IdentityTokenRecord,
  IdentityTokenRepository,
  IdentityTokenType,
} from "../../src/modules/identity/domain/ports/identity-token.repository";
import type { Mailer } from "../../src/modules/identity/domain/ports/mailer";

class InMemoryIdentityProvider implements IdentityProvider {
  public readonly users = new Map<string, IdentityUser>();
  public readonly resetPasswords: Array<{ userId: string; password: string }> = [];
  public readonly loggedOutUsers: string[] = [];

  public async findByEmail(email: string): Promise<IdentityUser | null> {
    return [...this.users.values()].find((u) => u.email.toLowerCase() === email.toLowerCase()) ?? null;
  }

  public async findByUsername(username: string): Promise<IdentityUser | null> {
    return (
      [...this.users.values()].find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null
    );
  }

  public async createUser(input: CreateIdentityUserInput): Promise<IdentityUser> {
    const user: IdentityUser = {
      id: crypto.randomUUID(),
      username: input.username,
      email: input.email,
      enabled: true,
      emailVerified: false,
    };
    this.users.set(user.id, user);
    return user;
  }

  public async markEmailVerified(userId: string): Promise<void> {
    const existing = this.users.get(userId);
    if (existing) {
      this.users.set(userId, { ...existing, emailVerified: true });
    }
  }

  public async resetPassword(userId: string, newPassword: string): Promise<void> {
    this.resetPasswords.push({ userId, password: newPassword });
  }

  public async logoutUserSessions(userId: string): Promise<void> {
    this.loggedOutUsers.push(userId);
  }

  public async passwordGrant(): Promise<PasswordGrantResult> {
    return { accessToken: "a", refreshToken: "r", expiresIn: 300 };
  }

  public async revokeRefreshToken(): Promise<void> {}
}

class InMemoryTokenRepository implements IdentityTokenRepository {
  public readonly records: IdentityTokenRecord[] = [];

  public async create(input: CreateIdentityTokenInput): Promise<IdentityTokenRecord> {
    const record: IdentityTokenRecord = {
      id: crypto.randomUUID(),
      ...input,
      usedAt: null,
      createdAt: new Date(),
    };
    this.records.push(record);
    return record;
  }

  public async invalidatePending(email: string, type: IdentityTokenType): Promise<void> {
    const now = new Date();
    for (let i = 0; i < this.records.length; i += 1) {
      const r = this.records[i]!;
      if (r.email === email && r.type === type && r.usedAt === null) {
        this.records[i] = { ...r, usedAt: now };
      }
    }
  }

  public async consumeByHash(
    tokenHash: string,
    type: IdentityTokenType,
  ): Promise<IdentityTokenRecord | null> {
    const now = Date.now();
    const index = this.records.findIndex(
      (r) =>
        r.tokenHash === tokenHash &&
        r.type === type &&
        r.usedAt === null &&
        r.expiresAt.getTime() > now,
    );
    if (index === -1) return null;
    const consumed = { ...this.records[index]!, usedAt: new Date() };
    this.records[index] = consumed;
    return consumed;
  }
}

class InMemoryMailer implements Mailer {
  public readonly sent: Array<{ kind: string; email: string; url: string }> = [];
  public failNext = false;

  public async sendVerificationEmail(input: {
    email: string;
    username: string;
    verifyUrl: string;
  }): Promise<void> {
    if (this.failNext) throw new Error("smtp down");
    this.sent.push({ kind: "verify", email: input.email, url: input.verifyUrl });
  }

  public async sendExistingAccountRegistrationEmail(input: {
    email: string;
    forgotPasswordUrl: string;
  }): Promise<void> {
    this.sent.push({ kind: "existing", email: input.email, url: input.forgotPasswordUrl });
  }

  public async sendPasswordResetEmail(input: {
    email: string;
    username: string;
    resetUrl: string;
  }): Promise<void> {
    if (this.failNext) throw new Error("smtp down");
    this.sent.push({ kind: "reset", email: input.email, url: input.resetUrl });
  }
}

class InMemoryTelemetry implements Telemetry {
  public readonly events: Array<{ event: string; outcome: BusinessOutcome }> = [];
  public businessEvent(event: string, outcome: BusinessOutcome): void {
    this.events.push({ event, outcome });
  }
}

describe("Identity use cases", () => {
  it("registers a new player, verifies email once, and rejects token reuse", async () => {
    const idp = new InMemoryIdentityProvider();
    const tokens = new InMemoryTokenRepository();
    const mailer = new InMemoryMailer();
    const telemetry = new InMemoryTelemetry();

    const register = new RegisterPlayerUseCase(idp, tokens, mailer, "https://crash.nextstage.tech", telemetry);
    await register.execute({ username: "alice", email: "Alice@Example.com", password: "Password1" });

    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.kind).toBe("verify");
    const rawToken = new URL(mailer.sent[0]!.url).searchParams.get("token")!;
    expect(tokens.records[0]?.tokenHash).not.toBe(rawToken);

    const verify = new VerifyEmailUseCase(idp, tokens, telemetry);
    await verify.execute(rawToken);

    const user = await idp.findByEmail("alice@example.com");
    expect(user?.emailVerified).toBe(true);

    // Second use of the same token must fail
    await expect(verify.execute(rawToken)).rejects.toThrow();
  });

  it("never alters an existing account on duplicate registration", async () => {
    const idp = new InMemoryIdentityProvider();
    await idp.createUser({ username: "bob", email: "bob@example.com", password: "Password1" });
    const tokens = new InMemoryTokenRepository();
    const mailer = new InMemoryMailer();
    const telemetry = new InMemoryTelemetry();

    const register = new RegisterPlayerUseCase(idp, tokens, mailer, "https://crash.nextstage.tech", telemetry);
    await register.execute({ username: "bob2", email: "bob@example.com", password: "NewPassword1" });

    expect(idp.users.size).toBe(1);
    expect(idp.resetPasswords).toHaveLength(0);
    expect(mailer.sent[0]?.kind).toBe("existing");
  });

  it("does not fail forgot-password when SMTP fails and resets password + logs out sessions", async () => {
    const idp = new InMemoryIdentityProvider();
    const user = await idp.createUser({ username: "carol", email: "carol@example.com", password: "Password1" });
    await idp.markEmailVerified(user.id);
    const tokens = new InMemoryTokenRepository();
    const mailer = new InMemoryMailer();
    const telemetry = new InMemoryTelemetry();

    const forgot = new ForgotPasswordUseCase(idp, tokens, mailer, "https://crash.nextstage.tech");
    mailer.failNext = true;
    await forgot.execute("carol@example.com");

    mailer.failNext = false;
    await forgot.execute("carol@example.com");
    const rawToken = new URL(mailer.sent[0]!.url).searchParams.get("token")!;

    const reset = new ResetPasswordUseCase(idp, tokens, telemetry);
    await reset.execute({ token: rawToken, password: "NewPassword2" });

    expect(idp.resetPasswords).toEqual([{ userId: user.id, password: "NewPassword2" }]);
    expect(idp.loggedOutUsers).toEqual([user.id]);
    await expect(reset.execute({ token: rawToken, password: "NewPassword3" })).rejects.toThrow();
  });
});
