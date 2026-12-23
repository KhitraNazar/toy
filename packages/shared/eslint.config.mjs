import { defineConfig } from 'eslint/config';
import { node } from '@toy-shop/eslint-config';

export default defineConfig([
  ...node,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
]);
