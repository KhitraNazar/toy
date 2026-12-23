import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Nest DI relies on decorator metadata (`emitDecoratorMetadata`). Vite's default
// transformer does not emit it, so test files are compiled with SWC instead.
export default defineConfig({
  plugins: [
    swc.vite({
      module: { type: 'es6' },
      jsc: {
        target: 'es2023',
        parser: { syntax: 'typescript', decorators: true },
        transform: { legacyDecorator: true, decoratorMetadata: true },
      },
    }),
  ],
  test: {
    include: ['src/**/*.spec.ts', 'test/**/*.e2e-spec.ts'],
  },
});
