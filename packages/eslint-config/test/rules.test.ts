import path from 'node:path';
import { ESLint, type Linter } from 'eslint';
import { describe, expect, it } from 'vitest';
import { api, base, next, node, react } from '@toy-shop/eslint-config';

const fixtures = path.join(import.meta.dirname, 'fixtures');

/** Fixture "packages", each mirrors a real workspace package and has its own tsconfig.json. */
const roots = {
  lib: path.join(fixtures, 'packages/lib'),
  api: path.join(fixtures, 'apps/api'),
  ui: path.join(fixtures, 'packages/ui'),
  storefront: path.join(fixtures, 'apps/storefront'),
} as const;

/** Rule ids that may implement an import ban; the developer picks one. */
const IMPORT_BAN_RULES = new Set([
  'no-restricted-imports',
  '@typescript-eslint/no-restricted-imports',
  'import/no-restricted-paths',
  'import-x/no-restricted-paths',
]);

const DIRECTIVE_DESCRIPTION_RULES = new Set([
  '@eslint-community/eslint-comments/require-description',
  'eslint-comments/require-description',
]);

/**
 * Lints a real fixture file the way a package's own `eslint.config.mjs` would:
 * cwd = package root, config from this package, `tsconfigRootDir` pointing at the package
 * (consumers pass `import.meta.dirname` there).
 */
async function lint(
  config: Linter.Config[],
  root: string,
  file: string,
): Promise<ESLint.LintResult> {
  const eslint = new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: [...config, { languageOptions: { parserOptions: { tsconfigRootDir: root } } }],
  });
  const [result] = await eslint.lintFiles([path.join(root, file)]);
  if (!result) throw new Error(`ESLint returned no result for ${file}`);
  // A crash (parser, unresolved plugin, file outside the TS project) must not pass as "no errors".
  expect(result.fatalErrorCount, JSON.stringify(result.messages)).toBe(0);
  return result;
}

function errorRuleIds(result: ESLint.LintResult): string[] {
  return result.messages.filter((m) => m.severity === 2).map((m) => m.ruleId ?? '<no rule id>');
}

function importBanErrors(result: ESLint.LintResult): string[] {
  return errorRuleIds(result).filter((id) => IMPORT_BAN_RULES.has(id));
}

/** The file was actually linted and nothing at all was reported (an ignored file yields a warning). */
function expectClean(result: ESLint.LintResult): void {
  expect(result.messages).toEqual([]);
  expect(result.errorCount).toBe(0);
  expect(result.warningCount).toBe(0);
}

describe('base: typescript-eslint strict with type information', () => {
  it('accepts a clean file with no messages at all', async () => {
    expectClean(await lint(base, roots.lib, 'src/clean.ts'));
  });

  it('rejects explicit any', async () => {
    const result = await lint(base, roots.lib, 'src/explicit-any.ts');
    expect(errorRuleIds(result)).toContain('@typescript-eslint/no-explicit-any');
  });

  it('rejects // @ts-ignore', async () => {
    const result = await lint(base, roots.lib, 'src/ts-ignore.ts');
    expect(errorRuleIds(result)).toContain('@typescript-eslint/ban-ts-comment');
  });

  it('rejects // @ts-expect-error without a description', async () => {
    const result = await lint(base, roots.lib, 'src/ts-expect-error-bare.ts');
    expect(errorRuleIds(result)).toContain('@typescript-eslint/ban-ts-comment');
  });

  it('allows // @ts-expect-error with a description', async () => {
    expectClean(await lint(base, roots.lib, 'src/ts-expect-error-described.ts'));
  });

  it('rejects eslint-disable-next-line without a "-- reason"', async () => {
    const result = await lint(base, roots.lib, 'src/eslint-disable-bare.ts');
    expect(errorRuleIds(result).some((id) => DIRECTIVE_DESCRIPTION_RULES.has(id))).toBe(true);
  });

  it('allows eslint-disable-next-line with a "-- reason"', async () => {
    expectClean(await lint(base, roots.lib, 'src/eslint-disable-described.ts'));
  });

  it('runs type-aware rules (floating promise)', async () => {
    const result = await lint(base, roots.lib, 'src/floating-promise.ts');
    expect(errorRuleIds(result)).toContain('@typescript-eslint/no-floating-promises');
  });
});

describe('node: packages', () => {
  it('accepts a clean file with no messages at all', async () => {
    expectClean(await lint(node, roots.lib, 'src/clean.ts'));
  });

  it('keeps the base rules (explicit any)', async () => {
    const result = await lint(node, roots.lib, 'src/explicit-any.ts');
    expect(errorRuleIds(result)).toContain('@typescript-eslint/no-explicit-any');
  });
});

describe('api: module boundaries (ADR-0001)', () => {
  it("allows a module to use another module's service and its own repository", async () => {
    expectClean(await lint(api, roots.api, 'src/modules/catalog/catalog.service.ts'));
  });

  it("rejects importing another module's repository", async () => {
    const result = await lint(api, roots.api, 'src/modules/catalog/imports-foreign-repository.ts');
    expect(importBanErrors(result)).not.toEqual([]);
  });

  it("rejects importing another module's repository without the .js extension", async () => {
    const result = await lint(
      api,
      roots.api,
      'src/modules/catalog/imports-foreign-repository-no-ext.ts',
    );
    expect(importBanErrors(result)).not.toEqual([]);
  });

  it("rejects another module's repository addressed through ../../modules/", async () => {
    const result = await lint(
      api,
      roots.api,
      'src/modules/catalog/imports-foreign-repository-via-modules.ts',
    );
    expect(importBanErrors(result)).not.toEqual([]);
  });

  it('allows importing infrastructure outside modules (../../config/env.js)', async () => {
    expectClean(await lint(api, roots.api, 'src/modules/catalog/imports-config.ts'));
  });

  it('allows a *.repository file outside modules (../../common/x.repository.js)', async () => {
    expectClean(await lint(api, roots.api, 'src/modules/catalog/imports-common-repository.ts'));
  });

  it('rejects leaving the module to import its own repository (../catalog/...)', async () => {
    const result = await lint(
      api,
      roots.api,
      'src/modules/catalog/imports-own-repository-via-sibling.ts',
    );
    expect(importBanErrors(result)).not.toEqual([]);
  });

  describe('from a nested folder (depth 2: catalog/dto/)', () => {
    it("rejects another module's repository", async () => {
      const result = await lint(
        api,
        roots.api,
        'src/modules/catalog/dto/imports-foreign-repository.ts',
      );
      expect(importBanErrors(result)).not.toEqual([]);
    });

    it('allows its own repository (../catalog.repository.js)', async () => {
      expectClean(await lint(api, roots.api, 'src/modules/catalog/dto/imports-own-repository.ts'));
    });

    it("allows another module's service", async () => {
      expectClean(await lint(api, roots.api, 'src/modules/catalog/dto/imports-foreign-service.ts'));
    });
  });

  it("rejects another module's repository from depth 3 (catalog/a/b/)", async () => {
    const result = await lint(
      api,
      roots.api,
      'src/modules/catalog/a/b/imports-foreign-repository.ts',
    );
    expect(importBanErrors(result)).not.toEqual([]);
  });

  it('keeps the base rules (explicit any)', async () => {
    const result = await lint(api, roots.api, 'src/modules/catalog/explicit-any.ts');
    expect(errorRuleIds(result)).toContain('@typescript-eslint/no-explicit-any');
  });
});

describe('react: packages/ui', () => {
  it('accepts relative imports inside the package', async () => {
    expectClean(await lint(react, roots.ui, 'src/components/relative-import.ts'));
  });

  it('rejects @toy-shop/ui/* alias imports inside the package', async () => {
    const result = await lint(react, roots.ui, 'src/components/alias-import.ts');
    expect(importBanErrors(result)).not.toEqual([]);
  });
});

describe('next: frontends have no DB access (ADR-0010)', () => {
  it('accepts a clean file with no messages at all', async () => {
    expectClean(await lint(next, roots.storefront, 'src/lib/clean.ts'));
  });

  it.each([
    ['@toy-shop/db', 'src/lib/imports-db.ts'],
    ['drizzle-orm', 'src/lib/imports-drizzle.ts'],
    ['drizzle-orm/pg-core', 'src/lib/imports-drizzle-subpath.ts'],
    ['postgres', 'src/lib/imports-postgres.ts'],
  ])('rejects importing %s', async (_specifier, file) => {
    const result = await lint(next, roots.storefront, file);
    expect(importBanErrors(result)).not.toEqual([]);
  });

  it('does not ban @toy-shop/api-client', async () => {
    // The package is not resolvable from fixtures, so only the import ban is asserted here.
    const result = await lint(next, roots.storefront, 'src/lib/imports-api-client.ts');
    expect(importBanErrors(result)).toEqual([]);
    // Not silently ignored: "no matching configuration" is reported as a message without a rule id.
    expect(result.messages.filter((m) => m.ruleId === null)).toEqual([]);
  });
});
