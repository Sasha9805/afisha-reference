import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTimestampsAndIndexes1798184317049 implements MigrationInterface {
  name = 'AddTimestampsAndIndexes1798184317049';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ADD "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ADD "deletedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ALTER COLUMN "createdAt" SET DEFAULT now()`,
    );
    await queryRunner.query(
      `ALTER TABLE "registrations" ALTER COLUMN "createdAt" SET DEFAULT now()`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_events_organizer" ON "events"  ("organizerId") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_events_status_startsAt" ON "events"  ("status", "startsAt") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_registrations_event" ON "registrations"  ("eventId") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_registrations_event"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_events_status_startsAt"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_events_organizer"`);
    await queryRunner.query(
      `ALTER TABLE "registrations" ALTER COLUMN "createdAt" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ALTER COLUMN "createdAt" DROP DEFAULT`,
    );
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "deletedAt"`);
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "updatedAt"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "createdAt"`);
  }
}
