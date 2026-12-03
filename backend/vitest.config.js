import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Replica-set tests are resource heavy and share one in-memory Mongo per file,
    // so files run sequentially in forked processes.
    pool: 'forks',
    fileParallelism: false,
    testTimeout: 120_000,
    hookTimeout: 120_000,
    include: ['src/**/__tests__/**/*.test.js'],
    env: {
      NODE_ENV: 'test',
      BCRYPT_ROUNDS: '4',
      DEV_MAIL_DIR: '.dev-mail-test',
    },
  },
});
