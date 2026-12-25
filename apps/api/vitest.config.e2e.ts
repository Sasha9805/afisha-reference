import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts', '**/*.db-spec.ts'],
    fileParallelism: false, // all files share one database
  },
});
