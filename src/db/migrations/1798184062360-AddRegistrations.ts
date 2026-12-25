import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRegistrations1798184062360 implements MigrationInterface {
  name = 'AddRegistrations1798184062360';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // written by hand: the generator does not notice a new name of a constraint
    await queryRunner.query(
      `ALTER TABLE "users" RENAME CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" TO "UQ_users_email"`,
    );
    await queryRunner.query(
      `CREATE TABLE "registrations" ("id" SERIAL NOT NULL, "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL, "userId" integer NOT NULL, "eventId" integer NOT NULL, CONSTRAINT "UQ_registrations_user_event" UNIQUE ("userId", "eventId"), CONSTRAINT "PK_6013e724d7b22929da9cd7282d1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "registrations" ADD CONSTRAINT "FK_registrations_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "registrations" ADD CONSTRAINT "FK_registrations_event" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "registrations" DROP CONSTRAINT "FK_registrations_event"`,
    );
    await queryRunner.query(
      `ALTER TABLE "registrations" DROP CONSTRAINT "FK_registrations_user"`,
    );
    await queryRunner.query(`DROP TABLE "registrations"`);
    await queryRunner.query(
      `ALTER TABLE "users" RENAME CONSTRAINT "UQ_users_email" TO "UQ_97672ac88f789774dd47f7c8be3"`,
    );
  }
}
