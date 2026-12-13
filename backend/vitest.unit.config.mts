import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'tests/lib/**/*.test.ts',
      'tests/products/**/*.test.ts',
      'tests/page-content/legacy-mapper*.test.ts',
      'tests/ops/env.test.ts',
    ],
    testTimeout: 15000,
  },
});
