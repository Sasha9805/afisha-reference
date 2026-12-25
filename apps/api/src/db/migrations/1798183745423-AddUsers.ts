import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUsers1798183745423 implements MigrationInterface {
  name = 'AddUsers1798183745423';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."users_role_enum" AS ENUM('user', 'organizer', 'admin')`,
    );
    await queryRunner.query(
      `CREATE TABLE "users" ("id" SERIAL NOT NULL, "email" character varying(254) NOT NULL, "name" character varying(80) NOT NULL, "role" "public"."users_role_enum" NOT NULL DEFAULT 'user', CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`,
    );
    // written by hand: old events have no organizer, so give them one
    await queryRunner.query(`ALTER TABLE "events" ADD "organizerId" integer`);
    await queryRunner.query(
      `INSERT INTO "users" ("email", "name", "role") SELECT 'archive@example.com', 'Archive', 'organizer' WHERE EXISTS (SELECT 1 FROM "events")`,
    );
    await queryRunner.query(
      `UPDATE "events" SET "organizerId" = (SELECT "id" FROM "users" WHERE "email" = 'archive@example.com')`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ALTER COLUMN "organizerId" SET NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ADD CONSTRAINT "FK_1024d476207981d1c72232cf3ca" FOREIGN KEY ("organizerId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "events" DROP CONSTRAINT "FK_1024d476207981d1c72232cf3ca"`,
    );
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "organizerId"`);
    await queryRunner.query(`DROP TABLE "users"`);
    await queryRunner.query(`DROP TYPE "public"."users_role_enum"`);
  }
}
