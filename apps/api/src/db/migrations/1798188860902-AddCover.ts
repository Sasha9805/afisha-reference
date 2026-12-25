import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCover1798188860902 implements MigrationInterface {
  name = 'AddCover1798188860902';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "events" ADD "coverPath" character varying(60)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "coverPath"`);
  }
}
