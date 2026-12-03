# Toy Shop

Інтернет-магазин іграшок і дитячих товарів. Проєкт розробляється в AI-engineering підході:
людина пише ТЗ, архітектуру і специфікації, агенти Claude Code реалізують їх через TDD,
хуки й CI перевіряють результат.

## Структура

```
docs/           ТЗ, архітектура, ADR (рішення і чому саме так)
specs/          специфікації фіч: spec.md → plan.md → tasks.md
.claude/        агенти, скіли, хуки для Claude Code
apps/           storefront (Next.js), admin (Next.js CMS), api (NestJS)
packages/       db (Drizzle), shared (типи, zod), ui (спільні компоненти)
```

## Як працюємо

1. Нова фіча → `/write-spec` → `specs/NNN-назва/spec.md` (пише і погоджує людина).
2. Агент `architect` → `plan.md` + `tasks.md`.
3. `/implement-task` → `test-writer` пише тести, `backend-dev` / `frontend-dev` реалізують.
4. Агент `code-reviewer` перевіряє дифф на відповідність spec і ADR.
5. PR → CI → merge.

## Старт

Вимоги: Node 24, pnpm (`corepack enable`), Docker.

```bash
cp .env.example .env
pnpm db:up          # Postgres + Redis
```

Далі виконай першу специфікацію: `specs/000-scaffold/` (див. її README).
