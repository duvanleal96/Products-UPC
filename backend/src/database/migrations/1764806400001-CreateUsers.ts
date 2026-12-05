import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUsers1764806400001 implements MigrationInterface {
  name = 'CreateUsers1764806400001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "users" (
        "id" SERIAL NOT NULL,
        "username" character varying(150) NOT NULL,
        "password_hash" character varying(100) NOT NULL,
        "role" character varying(20) NOT NULL,
        CONSTRAINT "UQ_users_username" UNIQUE ("username"),
        CONSTRAINT "CHK_users_role" CHECK ("role" IN ('admin', 'manager')),
        CONSTRAINT "PK_users" PRIMARY KEY ("id")
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "users"`);
  }
}
