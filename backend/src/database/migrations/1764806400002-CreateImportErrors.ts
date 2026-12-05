import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateImportErrors1764806400002 implements MigrationInterface {
  name = 'CreateImportErrors1764806400002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "import_errors" (
        "id" SERIAL NOT NULL,
        "line_number" integer NOT NULL,
        "source_id" character varying(50),
        "severity" character varying(20) NOT NULL,
        "reason" character varying(60) NOT NULL,
        "detail" text,
        "raw_line" text NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_import_errors" PRIMARY KEY ("id")
      )`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "import_errors"`);
  }
}
