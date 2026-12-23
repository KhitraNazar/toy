import { defineConfig } from 'eslint/config';
import { react } from '@toy-shop/eslint-config';

export default defineConfig([
  ...react,
  { languageOptions: { parserOptions: { tsconfigRootDir: import.meta.dirname } } },
]);
