import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['server/tests/**/*.test.ts', 'tests/**/*.test.ts'],
    coverage: {
      include: ['server/src/**/*.ts'],
      thresholds: { 100: true },
    },
  },
});
