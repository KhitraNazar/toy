# 000. Скелет монорепо

Статус: Погоджено

## Навіщо
Робочий фундамент, на якому агенти можуть реалізовувати фічі: три застосунки, спільні пакети,
БД, тести й CI, що працюють з першого дня.

## Критерії приймання
- [ ] AC1: `pnpm install` на чистому клоні проходить без помилок.
- [ ] AC2: `pnpm db:up` піднімає Postgres і Redis; `pnpm --filter @toy-shop/db db:migrate` проходить.
- [ ] AC3: `pnpm dev` запускає storefront (:3000), admin (:3001), api (:4000).
- [ ] AC4: `GET http://localhost:4000/api/health` → `200 { "status": "ok", "db": "ok", "redis": "ok" }`.
- [ ] AC5: `http://localhost:3000/uk` і `/en` показують заглушку головної з текстом з next-intl; `/` редіректить на `/uk`.
- [ ] AC6: `http://localhost:3001` показує заглушку CMS.
- [ ] AC7: `pnpm lint`, `pnpm typecheck`, `pnpm test` зелені в усіх пакетах (у кожному є хоча б один реальний тест).
- [ ] AC8: `pnpm api:generate` генерує `packages/api-client` з OpenAPI API, і storefront викликає health через нього.
- [ ] AC9: GitHub Actions на PR запускає lint, typecheck, test (з Postgres і Redis як services).

## Поза межами
Будь-яка бізнес-логіка, таблиці каталогу, автентифікація, дизайн.
