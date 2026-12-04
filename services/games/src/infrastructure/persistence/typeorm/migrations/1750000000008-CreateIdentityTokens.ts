import type { MigrationInterface, QueryRunner } from "typeorm";

export class CreateIdentityTokens1750000000008 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "identity_tokens" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "type" varchar(32) NOT NULL,
        "email" varchar(255) NOT NULL,
        "payload" jsonb NOT NULL DEFAULT '{}',
        "token_hash" varchar(64) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "used_at" timestamptz NULL,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "pk_identity_tokens" PRIMARY KEY ("id"),
        CONSTRAINT "uq_identity_tokens_token_hash" UNIQUE ("token_hash")
      )
    `);

    await queryRunner.query(`
      CREATE INDEX "idx_identity_tokens_email_type"
      ON "identity_tokens" ("email", "type")
      WHERE "used_at" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "idx_identity_tokens_email_type"`);
    await queryRunner.query(`DROP TABLE "identity_tokens"`);
  }
}
