import type { Linter } from 'eslint';

/** typescript-eslint strict-type-checked + project-wide rules (any, ts-comments, eslint-disable descriptions). */
export declare const base: Linter.Config[];
/** base + Node globals; for packages/* (shared, db, api-client, eslint-config). */
export declare const node: Linter.Config[];
/** node + module boundaries of apps/api (ADR-0001). */
export declare const api: Linter.Config[];
/** base + React; for packages/ui (bans `@toy-shop/ui/*` alias imports inside the package). */
export declare const react: Linter.Config[];
/** base + eslint-config-next; for apps/storefront and apps/admin (ADR-0010: no DB access). */
export declare const next: Linter.Config[];
