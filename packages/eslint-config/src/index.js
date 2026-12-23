import js from '@eslint/js';
import comments from '@eslint-community/eslint-plugin-eslint-comments/configs';
import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const JS_FILES = ['**/*.{js,mjs,cjs,jsx}'];

/** @type {import('eslint').Linter.Config[]} */
export const base = [
  {
    name: '@toy-shop/ignores',
    ignores: ['**/dist/**', '**/.next/**', '**/.turbo/**', '**/coverage/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  comments.recommended,
  {
    name: '@toy-shop/base',
    languageOptions: {
      parserOptions: {
        // Consumers set `tsconfigRootDir: import.meta.dirname` in their own eslint.config.mjs.
        projectService: true,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'error',
    },
    rules: {
      // CLAUDE.md: every eslint-disable needs a `-- reason`.
      '@eslint-community/eslint-comments/require-description': 'error',
      // CLAUDE.md: no @ts-ignore; @ts-expect-error only with a description.
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-expect-error': 'allow-with-description',
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-check': false,
          minimumDescriptionLength: 5,
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
      // Numbers in template literals (ports, ms, status codes) are unambiguous; strict's default bans them.
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      // `const { omitted: _omitted, ...rest } = value` is the idiomatic immutable omit.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    // Plain JS (eslint.config.mjs, postcss.config.mjs, scripts/*.mjs) is not part of any TS project.
    ...tseslint.configs.disableTypeChecked,
    name: '@toy-shop/js-without-types',
    files: JS_FILES,
  },
];

/** @type {import('eslint').Linter.Config[]} */
export const node = [
  ...base,
  {
    name: '@toy-shop/node',
    languageOptions: { globals: { ...globals.node } },
  },
];

/** A module's repository file (`x.repository`), with or without `.js`. */
const FOREIGN_INTERNALS = '[^/]+\\.repository(\\.js)?$';
/** Max nesting below `src/modules/<module>/` the boundary rule covers. */
const MAX_MODULE_DEPTH = 5;

/**
 * ADR-0001: a module reaches another module only through its service, never its repository.
 * A file at depth `d` inside `src/modules/<module>/` leaves its module with exactly `d` `../` segments,
 * so each depth gets its own pattern (flat config replaces, not merges, rule options per file).
 * The rule does not know the current module's name, so leaving the module and coming back
 * (`../catalog/catalog.repository.js` from `catalog/`) is banned too: inside a module, imports are
 * relative and never leave the module folder. Tables live in `@toy-shop/db`, not under `modules/`.
 */
const moduleBoundaries = Array.from({ length: MAX_MODULE_DEPTH }, (_, i) => {
  const depth = i + 1;
  const up = '\\.\\./'.repeat(depth);
  return {
    name: `@toy-shop/api/module-boundaries/depth-${String(depth)}`,
    files: [`src/modules/*/${'*/'.repeat(i)}*.{ts,mts,cts}`],
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: `^${up}(\\.\\./modules/)?(?!\\.\\.)[^/]+/(.+/)?${FOREIGN_INTERNALS}`,
              message:
                "Do not import another module's repository (ADR-0001); inside a module, import its files relatively without leaving the module folder.",
            },
          ],
        },
      ],
    },
  };
});

/** @type {import('eslint').Linter.Config[]} */
export const api = [
  ...node,
  {
    name: '@toy-shop/api/nest',
    rules: {
      // Nest modules are empty classes carrying a decorator (`@Module({...}) class XModule {}`).
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
    },
  },
  ...moduleBoundaries,
];

/** @type {import('eslint').Linter.Config[]} */
export const react = [
  ...base,
  {
    ...reactHooks.configs.flat['recommended-latest'],
    name: '@toy-shop/react/hooks',
  },
  {
    name: '@toy-shop/react',
    languageOptions: { globals: { ...globals.browser } },
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@toy-shop/ui/*'],
              message:
                'Use a relative import with .js inside packages/ui: the tsconfig alias exists only for the shadcn CLI and does not run after build.',
            },
          ],
        },
      ],
    },
  },
];

/**
 * eslint-config-next/core-web-vitals goes first (React, hooks, jsx-a11y, import, @next/next rules and
 * the Next parser setup), then base on top. `eslint-config-next/typescript` is not used: it is
 * `tseslint.configs.recommended`, a subset of strictTypeChecked from base.
 * @type {import('eslint').Linter.Config[]}
 */
export const next = [
  ...nextCoreWebVitals,
  ...base,
  {
    name: '@toy-shop/next',
    rules: {
      '@typescript-eslint/no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@toy-shop/db',
                '@toy-shop/db/*',
                'drizzle-orm',
                'drizzle-orm/*',
                'drizzle-kit',
                'postgres',
                'postgres/*',
              ],
              message: 'ADR-0010: frontends have no DB access, use @toy-shop/api-client.',
            },
          ],
        },
      ],
    },
  },
];
