# Toy Shop — правила для агентів

Інтернет-магазин іграшок. pnpm + Turborepo монорепо, TypeScript скрізь.

## Перед будь-якою роботою прочитай
- `docs/tz.md` — що будуємо і що НЕ входить у MVP.
- `docs/architecture.md` — модулі, їхні межі, структура коду.
- `docs/adr/` — прийняті рішення. Не порушуй їх. Якщо задача вимагає іншого рішення — зупинись і запропонуй нове ADR.
- Специфікацію фічі, над якою працюєш: `specs/NNN-*/spec.md`, `plan.md`, `tasks.md`.

## Процес (spec-driven + TDD)
1. Немає специфікації — немає коду. Якщо задача не описана в `specs/`, спочатку `/write-spec`.
2. Одна задача з `tasks.md` за раз (`/implement-task`).
3. Спочатку тест, який падає з правильної причини. Потім мінімальний код. Потім рефакторинг.
4. Після задачі: `pnpm lint && pnpm typecheck && pnpm test` мають бути зелені. Відміть задачу в `tasks.md`.
5. Не роби того, чого немає в задачі. Помітив проблему поза задачею — допиши її в `specs/NNN/notes.md`.

## Структура
```
apps/api          NestJS, модулі в src/modules/<module>/   :4000
apps/storefront   Next.js, next-intl, /[locale]/...         :3000
apps/admin        Next.js CMS                               :3001
packages/db       Drizzle-схема, міграції, сиди
packages/shared   zod-схеми, спільні типи
packages/ui       shadcn/ui компоненти
packages/api-client  згенерований з OpenAPI — НЕ редагувати вручну
```

## Жорсткі правила
- Гроші — цілі копійки, поле `*Kopecks`. Жодних float (ADR-0003).
- Модуль не імпортує репозиторій чи таблиці іншого модуля — лише його сервіс (ADR-0001).
- Фронти не ходять у БД і не містять бізнес-логіки — лише `@toy-shop/api-client` (ADR-0010).
- Зовнішні виклики (Telegram, листи) — лише через чергу (ADR-0009).
- Усі входи API валідуються zod. Помилки у форматі `{ error: { code, message, details? } }`.
- Застосовані міграції не редагувати. Зміна схеми → `pnpm --filter @toy-shop/db db:generate` → переглянути SQL.
- Не читати й не комітити `.env`. Нові змінні — в `.env.example`.
- Ніяких `any`, `@ts-ignore`, `eslint-disable` без коментаря з причиною.
- Тексти інтерфейсу — лише через i18n-ключі, не хардкодом.

## Команди
```bash
pnpm db:up                 # Postgres + Redis у Docker
pnpm dev                   # усі застосунки
pnpm lint | typecheck | test
pnpm --filter @toy-shop/api test
pnpm --filter @toy-shop/db db:generate | db:migrate | db:seed
pnpm api:generate          # перегенерувати api-client з OpenAPI
```

## Стиль коду
- Іменування: файли kebab-case, класи PascalCase, змінні camelCase, таблиці snake_case у множині.
- Код, назви, коміти — англійською. Документація і тексти UI — українською (та англійською для EN-локалі).
- Коміти: Conventional Commits (`feat(catalog): add age group filter`).

## Агенти й скіли
- Агенти в `.claude/agents/`: `architect`, `backend-dev`, `frontend-dev`, `test-writer`, `code-reviewer`.
- Скіли в `.claude/skills/`: `write-spec`, `implement-task`, `new-api-module`, `db-migration`.
