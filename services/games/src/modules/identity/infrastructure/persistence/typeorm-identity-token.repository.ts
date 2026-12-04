import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { IsNull, Repository } from "typeorm";
import type {
  CreateIdentityTokenInput,
  IdentityTokenRecord,
  IdentityTokenRepository,
  IdentityTokenType,
} from "../../domain/ports/identity-token.repository";
import { IdentityTokenOrmEntity } from "./identity-token.orm-entity";

@Injectable()
export class TypeOrmIdentityTokenRepository implements IdentityTokenRepository {
  public constructor(
    @InjectRepository(IdentityTokenOrmEntity)
    private readonly repository: Repository<IdentityTokenOrmEntity>,
  ) {}

  public async create(input: CreateIdentityTokenInput): Promise<IdentityTokenRecord> {
    const entity = this.repository.create({
      type: input.type,
      email: input.email,
      payload: input.payload,
      tokenHash: input.tokenHash,
      expiresAt: input.expiresAt,
      usedAt: null,
    });

    const saved = await this.repository.save(entity);
    return this.toRecord(saved);
  }

  public async invalidatePending(email: string, type: IdentityTokenType): Promise<void> {
    await this.repository.update(
      { email, type, usedAt: IsNull() },
      { usedAt: new Date() },
    );
  }

  public async consumeByHash(
    tokenHash: string,
    type: IdentityTokenType,
  ): Promise<IdentityTokenRecord | null> {
    // Atomic single-use consumption: two concurrent requests cannot both consume the token.
    const rows = (await this.repository.query(
      `UPDATE "identity_tokens"
       SET "used_at" = now()
       WHERE "token_hash" = $1
         AND "type" = $2
         AND "used_at" IS NULL
         AND "expires_at" > now()
       RETURNING "id", "type", "email", "payload", "token_hash", "expires_at", "used_at", "created_at"`,
      [tokenHash, type],
    )) as Array<{
      id: string;
      type: IdentityTokenType;
      email: string;
      payload: Record<string, unknown>;
      token_hash: string;
      expires_at: string | Date;
      used_at: string | Date | null;
      created_at: string | Date;
    }>;

    // TypeORM pg driver returns [rows, rowCount] for UPDATE ... RETURNING
    const flatRows = Array.isArray(rows[0])
      ? (rows[0] as typeof rows)
      : rows;
    const row = flatRows[0];
    if (!row) {
      return null;
    }

    return {
      id: row.id,
      type: row.type,
      email: row.email,
      payload: row.payload ?? {},
      tokenHash: row.token_hash,
      expiresAt: new Date(row.expires_at),
      usedAt: row.used_at ? new Date(row.used_at) : null,
      createdAt: new Date(row.created_at),
    };
  }

  private toRecord(entity: IdentityTokenOrmEntity): IdentityTokenRecord {
    return {
      id: entity.id,
      type: entity.type,
      email: entity.email,
      payload: entity.payload ?? {},
      tokenHash: entity.tokenHash,
      expiresAt: entity.expiresAt,
      usedAt: entity.usedAt,
      createdAt: entity.createdAt,
    };
  }
}
