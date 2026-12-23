import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Type-aware linting spins up a TypeScript program per fixture project.
    testTimeout: 60_000,
  },
});
