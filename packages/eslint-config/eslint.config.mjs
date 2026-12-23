import { defineConfig, globalIgnores } from 'eslint/config';
import { node } from './src/index.js';

export default defineConfig([
  globalIgnores(['test/fixtures/**']),
  ...node,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
]);
