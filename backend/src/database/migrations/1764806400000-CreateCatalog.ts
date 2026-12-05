import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCatalog1764806400000 implements MigrationInterface {
  name = 'CreateCatalog1764806400000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "categories" (
        "id" SERIAL NOT NULL,
        "code" character varying(20) NOT NULL,
        CONSTRAINT "UQ_categories_code" UNIQUE ("code"),
        CONSTRAINT "PK_categories" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE TABLE "sub_categories" (
        "id" SERIAL NOT NULL,
        "code" character varying(30) NOT NULL,
        "category_id" integer NOT NULL,
        CONSTRAINT "UQ_sub_categories_code" UNIQUE ("code"),
        CONSTRAINT "PK_sub_categories" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_sub_categories_category_id" ON "sub_categories" ("category_id")`,
    );
    await queryRunner.query(
      `CREATE TABLE "products" (
        "id" SERIAL NOT NULL,
        "upc_code" character(12) NOT NULL,
        "upc_description" character varying(255),
        "sub_category_id" integer NOT NULL,
        "date_added" TIMESTAMP WITH TIME ZONE NOT NULL,
        "updated_date" TIMESTAMP WITH TIME ZONE NOT NULL,
        "added_by" character varying(100) NOT NULL,
        "modified_by" character varying(100) NOT NULL,
        CONSTRAINT "UQ_products_upc_code" UNIQUE ("upc_code"),
        CONSTRAINT "CHK_products_upc_code_format" CHECK ("upc_code" ~ '^[0-9]{12}$'),
        CONSTRAINT "PK_products" PRIMARY KEY ("id")
      )`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_products_sub_category_id" ON "products" ("sub_category_id")`,
    );
    await queryRunner.query(
      `ALTER TABLE "sub_categories" ADD CONSTRAINT "FK_sub_categories_category"
       FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "products" ADD CONSTRAINT "FK_products_sub_category"
       FOREIGN KEY ("sub_category_id") REFERENCES "sub_categories"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "products" DROP CONSTRAINT "FK_products_sub_category"`,
    );
    await queryRunner.query(
      `ALTER TABLE "sub_categories" DROP CONSTRAINT "FK_sub_categories_category"`,
    );
    await queryRunner.query(`DROP INDEX "IDX_products_sub_category_id"`);
    await queryRunner.query(`DROP TABLE "products"`);
    await queryRunner.query(`DROP INDEX "IDX_sub_categories_category_id"`);
    await queryRunner.query(`DROP TABLE "sub_categories"`);
    await queryRunner.query(`DROP TABLE "categories"`);
  }
}
