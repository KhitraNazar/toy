# 000. Задачі

Версії пакетів — актуальні стабільні на момент встановлення (`pnpm add <pkg>` без версії).
Генератори запускай з `pnpm dlx`, з прапорцями без інтерактивних питань.

- [x] T01 [root] Інструменти кореня
  - `corepack enable`; додати `packageManager` у package.json; `pnpm add -Dw turbo typescript prettier`.
  - Готово, коли: `pnpm turbo --version` працює.

- [x] T02 [packages/shared] Пакет `@toy-shop/shared`
  - TS, zod, Vitest. Експорт `healthResponseSchema`.
  - Тест: схема приймає валідний health-відповідь і відхиляє невалідний.

- [x] T03 [packages/db] Пакет `@toy-shop/db`
  - Drizzle + `postgres` драйвер + drizzle-kit. Скрипти `db:generate`, `db:migrate`, `db:seed`.
  - Перша міграція: `CREATE EXTENSION IF NOT EXISTS pg_trgm`.
  - Тест (інтеграційний): підключення до БД і `select 1`.
  - Залежить від: T01

- [x] T04 [apps/api] NestJS застосунок `@toy-shop/api`
  - Генерувати Nest CLI в `apps/api` (без git, pnpm). Глобальний префікс `/api`, порт з `API_PORT`.
  - Конфіг через zod-валідацію env (падає на старті, якщо змінних немає).
  - Vitest замість Jest.
  - Залежить від: T02, T03

- [x] T05 [apps/api] Health-ендпоінт
  - Тест (e2e): `GET /api/health` → 200 з `db: ok`, `redis: ok`; при недоступному Redis → 503.
  - Залежить від: T04

- [x] T06 [apps/api] OpenAPI
  - Генерація OpenAPI з zod-схем, ендпоінт `/api/openapi.json`.
  - Тест: документ містить шлях `/api/health`.
  - Залежить від: T05

- [x] T07 [packages/api-client] Згенерований клієнт
  - `openapi-typescript` + `openapi-fetch`; кореневий скрипт `pnpm api:generate`.
  - Згенеровані файли в `src/generated/` (позначені як generated).
  - Залежить від: T06

- [x] T08 [packages/ui] Пакет `@toy-shop/ui`
  - Tailwind + shadcn/ui базова конфігурація, компонент `Button`.
  - Тест: Button рендериться (Vitest + Testing Library).

- [x] T09 [apps/storefront] Next.js вітрина
  - create-next-app (App Router, TS, Tailwind, ESLint, `src/`-директорія), порт 3000, підключити `@toy-shop/ui`.
  - next-intl: локалі `uk` (default), `en`; `/` → `/uk`; `messages/uk.json`, `messages/en.json`.
  - Головна-заглушка показує статус API через api-client.
  - Тест: Playwright — `/uk` і `/en` показують перекладений заголовок.
  - Залежить від: T07, T08

- [x] T10 [apps/admin] Next.js CMS
  - create-next-app, порт 3001, заглушка «Toy Shop CMS».
  - Тест: Playwright — сторінка відкривається, заголовок видно.
  - Залежить від: T08

- [x] T11 [root] ESLint і typecheck у всіх пакетах
  - Кожен пакет має скрипти `lint`, `typecheck`, `test`.
  - Готово, коли: `pnpm lint && pnpm typecheck && pnpm test` зелені з кореня.

- [ ] T12 [ci] GitHub Actions
  - `.github/workflows/ci.yml`: pnpm cache, services postgres:17 + redis:7, migrate, lint, typecheck, test,
    перевірка що `pnpm api:generate` не дає диффу.
  - Залежить від: T11

## Покриття
| AC | Задачі |
|---|---|
| AC1 | T01–T11 |
| AC2 | T03 |
| AC3 | T04, T09, T10 |
| AC4 | T05 |
| AC5 | T09 |
| AC6 | T10 |
| AC7 | T11 |
| AC8 | T07, T09 |
| AC9 | T12 |
