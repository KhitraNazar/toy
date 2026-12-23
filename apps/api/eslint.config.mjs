import { defineConfig } from 'eslint/config';
import { api } from '@toy-shop/eslint-config';

export default defineConfig([
  ...api,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
]);
