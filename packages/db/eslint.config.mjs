import { defineConfig, globalIgnores } from 'eslint/config';
import { node } from '@toy-shop/eslint-config';

export default defineConfig([
  globalIgnores(['migrations/**']),
  ...node,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
]);
