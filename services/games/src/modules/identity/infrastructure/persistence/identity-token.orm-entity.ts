import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from "typeorm";

export type IdentityTokenType = "verify_email" | "password_reset";

@Entity({ name: "identity_tokens" })
export class IdentityTokenOrmEntity {
  @PrimaryGeneratedColumn("uuid")
  public id!: string;

  @Column({ name: "type", type: "varchar", length: 32 })
  public type!: IdentityTokenType;

  @Column({ name: "email", type: "varchar", length: 255 })
  public email!: string;

  @Column({ name: "payload", type: "jsonb", default: () => "'{}'" })
  public payload!: Record<string, unknown>;

  @Column({ name: "token_hash", type: "varchar", length: 64, unique: true })
  public tokenHash!: string;

  @Column({ name: "expires_at", type: "timestamptz" })
  public expiresAt!: Date;

  @Column({ name: "used_at", type: "timestamptz", nullable: true })
  public usedAt!: Date | null;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  public createdAt!: Date;
}
