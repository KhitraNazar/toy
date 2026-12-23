# Архітектура

## Огляд

```
apps/storefront  Next.js, SSR, next-intl (uk/en)   :3000 ─┐
apps/admin       Next.js, CMS (uk)                 :3001 ─┼─► apps/api  NestJS  :4000 ─► PostgreSQL
                                                          │                          ─► Redis (BullMQ)
                         @toy-shop/api-client  ◄── OpenAPI┘                          ─► Telegram Bot API
                                                                                     ─► Nova Poshta API
```

- **apps/api** — модульний моноліт (ADR-0001). Єдине джерело бізнес-логіки.
- **apps/storefront**, **apps/admin** — лише UI. Ніякої бізнес-логіки й прямого доступу до БД:
  тільки через API за згенерованим клієнтом (ADR-0010).
- **packages/db** — Drizzle-схема, міграції, сиди (ADR-0002). Використовується лише `apps/api`.
- **packages/shared** — zod-схеми і типи, спільні для фронтів і бекенду.
- **packages/ui** — спільні UI-компоненти (shadcn/ui + Tailwind).
- **packages/api-client** — клієнт, згенерований з OpenAPI-специфікації API.

## Модулі API

| Модуль | Відповідальність | Залежить від |
|---|---|---|
| `catalog` | товари, типи, бренди, вікові групи, фільтри, пошук | `pricing`, `inventory` (лише читання) |
| `inventory` | залишки, резервування, статус наявності | — |
| `pricing` | розрахунок ціни (знижка; пізніше промокоди, бонуси) | — |
| `cart` | кошик гостя | `catalog`, `pricing`, `inventory` |
| `orders` | оформлення, збереження замовлення | `cart`, `pricing`, `inventory`, `shipping`, `notifications` |
| `shipping` | Нова Пошта (міста, відділення), Укрпошта | — |
| `payments` | `PaymentProvider`; MVP: `CashOnDelivery` | — |
| `notifications` | черга BullMQ → Telegram | — |
| `media` | завантаження і зберігання фото | — |
| `content` | банери | `media` |
| `admin-auth` | вхід адміна, сесії, guard для `/admin/*` | — |
| `health` | `GET /api/health` (без версії): стан Postgres і Redis | `database`, `redis` |

Інфраструктурні модулі (`apps/api/src/config/`, `apps/api/src/infra/<name>/`), без бізнес-логіки і без власних таблиць:
`config` (zod-валідація env), `database` (клієнт `@toy-shop/db`), `redis` (клієнт ioredis). Їх можуть імпортувати всі модулі.

### Правила між модулями

1. Модуль звертається до іншого лише через його експортований сервіс (`XxxService`), не до його таблиць.
2. Кожна таблиця належить рівно одному модулю.
3. Циклічні залежності заборонені. Якщо виникають — винеси спільне в окремий модуль або подію.
4. Побічні ефекти (Telegram, листи) — лише через чергу, ніколи синхронно в запиті (ADR-0009).

## Структура модуля API

```
apps/api/src/modules/<module>/
  <module>.module.ts
  <module>.controller.ts          публічні ендпоінти  /api/v1/...
  <module>.admin.controller.ts    адмін-ендпоінти     /api/admin/...  (за guard)
  <module>.service.ts             бізнес-логіка
  <module>.repository.ts          запити Drizzle (лише таблиці цього модуля)
  dto/                            zod-схеми запитів і відповідей
  <module>.service.spec.ts        юніт-тести
test/<module>.e2e-spec.ts         інтеграційні тести з реальним Postgres
```

## Дані

Основні таблиці (власник у дужках):

- `products`, `product_translations`, `product_images`, `product_age_groups` (catalog)
- `toy_types`, `toy_type_translations`, `brands`, `age_groups` (catalog)
- `inventory` — `product_id`, `on_hand`, `reserved`, `low_stock_threshold` (inventory)
- `carts`, `cart_items` (cart)
- `orders`, `order_items`, `order_status_history` (orders)
- `banners`, `banner_translations` (content)
- `admin_users`, `admin_sessions` (admin-auth)

Ключові правила — в ADR: гроші в копійках (0003), знімки в позиціях замовлення (0004),
атомарне резервування (0005), статуси як автомат (0006), ідемпотентне оформлення (0007).

## API

- Публічне: `/api/v1/*`. Адмінське: `/api/admin/*` (сесійна cookie + guard).
- Валідація: zod на вході і виході.
- Помилки: єдиний формат `{ error: { code, message, details? } }`.
- OpenAPI генерується з контролерів; з нього — `packages/api-client`.

## Тестування

- Юніт (Vitest): логіка сервісів — pricing, inventory, state machine замовлення.
- Інтеграційні (Vitest + реальний Postgres у Docker): репозиторії, ендпоінти.
- E2E (Playwright): каталог → кошик → оформлення → «Дякуємо».
- TDD: тест пишеться до коду (див. `.claude/skills/implement-task`).
