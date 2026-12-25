import type { DataSource } from 'typeorm';

// All queries of the application go into one transaction, and it is never
// committed: after the returned function the database is as before.
// `dataSource.transaction` inside it becomes a SAVEPOINT
export async function startRollback(
  dataSource: DataSource,
): Promise<() => Promise<void>> {
  const createQueryRunner = dataSource.createQueryRunner.bind(dataSource);
  const runner = dataSource.createQueryRunner();
  const release = runner.release.bind(runner);
  await runner.startTransaction();

  runner.release = async () => {}; // TypeORM must not give it back to the pool
  dataSource.createQueryRunner = () => runner;

  return async () => {
    dataSource.createQueryRunner = createQueryRunner;
    runner.release = release;
    await runner.rollbackTransaction();
    await runner.release();
  };
}
