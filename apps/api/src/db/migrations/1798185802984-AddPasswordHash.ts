import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPasswordHash1798185802984 implements MigrationInterface {
  name = 'AddPasswordHash1798185802984';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // changed by hand: the table already has users, and they have no password
    await queryRunner.query(
      `ALTER TABLE "users" ADD "passwordHash" character varying(255)`,
    );
    await queryRunner.query(`UPDATE "users" SET "passwordHash" = '!'`);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "passwordHash" SET NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "passwordHash"`);
  }
}
