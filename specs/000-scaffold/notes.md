# 000. Нотатки

## T01
- **pnpm 12 не запускається через corepack** (у т.ч. corepack 0.37 з Node 24): corepack шукає
  `bin/pnpm.cjs`, а в pnpm 12 інша структура бінарників. Тому зафіксовано `pnpm@11.29.1`
  (остання 11.x). Повернутися до питання, коли corepack підтримає pnpm 12.
- **TypeScript встановився як 7.x** (нативний компілятор). Перевірити сумісність із NestJS CLI,
  typescript-eslint, Next.js і drizzle-kit на T04/T09/T11. Якщо щось несумісне, зафіксувати `typescript@5`
  і записати рішення.
- **`pnpm format:check` червоний**: 31 наявний файл (docs, specs) не відформатовано Prettier.
  У T01 це не входить. Варто окремо запустити `pnpm format` або додати `.prettierignore`.
- `.nvmrc` уже містить `24`, але за замовчуванням у системі стоїть Node 22, тож у терміналі проєкту треба виконати `nvm use`.

## T02
- **Ризик для T04:** `@toy-shop/shared` експортує сирий TS (`./src/index.ts`), імпорти записано без розширень.
  Vitest і Next з цим працюють, але NestJS після `tsc` запускається звичайним Node, який таке не завантажить.
  Вирішити в T04: додати build-крок для shared, бандлер для api або `.js`-розширення в імпортах.
- **Для T05:** схема не повʼязує `status` з `db` і `redis`, бо це правило сервісу. E2e-тест T05 має перевіряти,
  що `status: "error"` повертається разом із 503.

## T03
- **Окрема тестова БД.** Зараз globalSetup застосовує міграції до dev-БД `toyshop`, тож майбутні інтеграційні тести
  писатимуть у ту саму базу. Варто завести `toyshop_test` (або `DATABASE_URL_TEST` у `.env.example`) до появи перших таблиць.
- **Гонка міграцій.** Drizzle migrator не бере advisory lock. Коли з T04 тести api теж застосовуватимуть міграції
  паралельно в `turbo test`, можлива гонка. Варіанти: обгорнути міграції в `pg_advisory_lock` або мігрувати один раз до тестів.
- **Типізація `db.query.*`.** `createDb` створює drizzle без `{ schema }`. З першою таблицею треба передати схему
  і оновити тип `DbHandle`.
- **Попередження pnpm про esbuild.** pnpm показує `ERR_PNPM_IGNORED_BUILDS` для esbuild (його тягнуть drizzle-kit і tsx).
  Без build-скриптів усе працює, тож налаштування pnpm не змінювали.
- **Для T04:** файл `.env` не входить у хеш задач turbo. Коли тести api читатимуть `.env` і кешуватимуться,
  зміна `.env` не скине кеш. Додати `"globalDependencies": [".env"]` або вимкнути кеш для інтеграційних тестів.
- **Для T12:** `db:generate` вимагає `DATABASE_URL` (так налаштовано `drizzle.config.ts`), хоча генерації база не потрібна.
  У CI змінну треба задати до цього кроку.

## T04
- **TypeScript 6 (ADR-0013).** Вирішує ризики з T01 і T02: увесь монорепо на `typescript@^6` (у lockfile лише 6.0.3),
  `shared` і `db` збираються `tsc` у `dist/`, відносні імпорти з `.js`, `module: nodenext`.
- **Watch-режим пакетів не зроблено.** `turbo dev` один раз збирає `^build`, але зміни в `shared`/`db` під час `pnpm dev`
  api не побачить без ручного `build`. Варіант: скрипт `dev: tsc -p tsconfig.build.json --watch` у пакетах
  (persistent-задача turbo), але тоді `dev` api не має чекати на `^dev`.
- **api ще не залежить від `@toy-shop/shared` і `@toy-shop/db`.** Перевірено тимчасово: з `workspace:*` api бачить
  типи обох пакетів, `node dist/...` імпортує їх після білду, turbo збирає їх перед `typecheck` api. Залежності прибрано;
  їх треба додати в T05 (health).
- **`ConfigModule` викликає `parseEnv(process.env)` вдруге.** `main.ts` парсить env до старту Nest, щоб падати
  зрозуміло, а модуль парсить окремо для DI. Це дешево, але якщо знадобиться один джерело, можна зробити
  `ConfigModule.forRoot(env)`.
- **`dev` використовує `nest start --env-file ../../.env`** (Nest CLI 12 пропускає відсутній файл і перезапускає
  застосунок при його зміні). `start` запускає звичайний Node: `node --env-file-if-exists=../../.env dist/main.js`.
  Змінні з оточення мають пріоритет (перевірено).
- **Шум від pnpm `verifyDepsBeforeRun`.** Кожен `pnpm <script>` пробує install і пише
  `ERR_PNPM_IGNORED_BUILDS` (тепер також для `@swc/core`) та WARN про «install failed». Скрипти при цьому працюють.
  Варто вирішити через `pnpm approve-builds` або `onlyBuiltDependencies` у `pnpm-workspace.yaml`.
- **Різні `@types/node`:** `packages/db` має `^26`, `apps/api` має `^24` (Node 24). Варто вирівняти на `^24`.
- **У тестах `shared` і `db` змінено лише шляхи імпорту** (`./health.js`, `./client.js`) через `nodenext`. Логіку тестів не змінено.

## Після T04
- Зроблено: `pnpm approve-builds esbuild @swc/core` (`allowBuilds` у `pnpm-workspace.yaml`), тож `pnpm install` знову
  завершується з кодом 0 (AC1, T12). Прибрано `source-map-support`, у `start` додано `--enable-source-maps`, `@types/node` вирівняно на `^24`.
- **Для T05:**
  - додати api залежності `workspace:*` на `@toy-shop/shared` і `@toy-shop/db`;
  - додати в пакети `dev: tsc -p tsconfig.build.json --watch` (вимога ADR-0013);
  - `ConfigModule.forRoot(env)` замість повторного `parseEnv`;
  - `enableShutdownHooks()` у `createApp`;
  - e2e-тест на `createApp(AppModule)`.
- **Відкрито:** глобальний exception filter у форматі `{ error: { code, message, details? } }` (CLAUDE.md). Зробити в T05.

## T05
- **`abortOnError: false` у `createApp`.** За замовчуванням Nest на помилці DI викликає `process.abort()` (SIGABRT, без
  зрозумілого виходу). Тепер помилка env відхиляє `createApp`, процес виходить з кодом 1, а повідомлення називає змінні.
  Повторний `parseEnv` у `main.ts` прибрано, порт береться з `ConfigService`. Помилка друкується двічі (логер Nest і Node).
- **turbo env.** Для `dev` додано `passThroughEnv` (`API_PORT`, `DATABASE_URL`, `REDIS_URL`), тож `API_PORT=4124 pnpm dev` працює.
  `@toy-shop/api#test` без кешу, як `@toy-shop/db#test`.
- **Осиротілі `nest start --watch`.** Якщо зупинити `turbo dev` сигналом TERM (а не Ctrl+C/SIGINT), процес `nest start` і його
  дочірній api лишаються живими і тримають порт. SIGINT зупиняє все чисто.
- **`drizzle-orm` перенесено в `dependencies` api**: `HealthService` імпортує `sql` у рантаймі.
- **Юніт-тесту `health.service.spec.ts` немає**, поведінку покриває e2e. Репозиторію в `health` немає, бо немає таблиць.
- **Lint.** У пакетах ще немає скриптів `lint` (T11), тож `pnpm lint` нічого не перевіряє.
- **Після ревʼю T05.** `ConfigModule.forRoot(raw)` (global) реєструє `createApp`, а не `AppModule`:
  `createApp(root, { env })` обгортає root у хост-модуль, `process.env` не змінюється. Тому й `ProbeModule` у тестах
  проходить валідацію env.
  `createDb(url, { connectTimeoutSeconds = 5, closeTimeoutSeconds = 1 })`, а `close()` викликає `end({ timeout })`.
  Фільтр для 5xx з `HttpException` лишає статус і code, але message замінює на загальний текст, details відкидає, помилку логує.
  Після SIGTERM Nest повторно надсилає собі сигнал, тож код виходу 143. Це очікувано.
- **Після ревʼю T05 (відкладено):**
  - `CLIENT PAUSE ... ALL` у `health.e2e-spec.ts` призупиняє весь Redis на 3 с. З появою тестів BullMQ треба ізолювати:
    `fileParallelism: false` для e2e або окремий Redis чи база для тестів.
  - Опції `createDb` (`connectTimeoutSeconds`, `closeTimeoutSeconds`) варто покрити інтеграційним тестом у `packages/db`.
  - Блок 404 у `health.e2e-spec.ts` дублює `error-format.e2e-spec.ts`, його можна перенести.

## T06
- **Бібліотека: `@nestjs/swagger` 12 + нативна підтримка Standard Schema у Nest 12, без `nestjs-zod`.** `nestjs-zod` 5.6.0
  (остання) має peer `@nestjs/common ^10 || ^11` і `@nestjs/swagger` до `^11`, тобто Nest 12 не підтримує. Nest 12 має це з коробки:
  zod 4 реалізує Standard (JSON) Schema, `@ApiResponse({ standardSchema })` конвертує схему через `~standard.jsonSchema`
  з target `openapi-3.0` (там `enum`, а не `const`), а `@Body({ schema })`/`@Query({ schema })` разом зі `StandardSchemaValidationPipe`
  з `@nestjs/common` валідують входи. Власний хелпер на `z.toJSONSchema` не знадобився.
- **Для першої фічі з входами:** `StandardSchemaValidationPipe` за замовчуванням кидає `BadRequestException` зі списком рядків.
  Наш фільтр перетворить це на `code: BAD_REQUEST`, `details: [рядки]`. Щоб отримати `VALIDATION_ERROR` зі структурованими `details`,
  потрібні `exceptionFactory` у pipe і підтримка явного `code` у `AllExceptionsFilter` (зараз code береться лише зі статусу).
  Pipe глобально ще не підключено.
- **Схема health інлайниться** у 200 і 503 (у `components.schemas` порожньо). Щоб клієнт отримав іменований тип `HealthResponse`,
  можна додати схемі `.meta({ id: 'HealthResponse' })` у `shared`. Перевірити, як конвертер Swagger обробляє `$defs`/id, і вирішити в T07.
- **`openapi:export`** (`nest build && node dist/openapi-export.js`) створює застосунок тим самим `createApp`, робить `init` без `listen`,
  пише `apps/api/openapi.json` і закриває застосунок. Потрібні змінні env (валідація `parseEnv`), але живі Postgres і Redis не потрібні:
  postgres.js підключається ліниво, а ioredis лише попередить у лог. Файл поки в `.gitignore`. Комітити його чи ні, вирішимо в T07.
  Скрипт не збирає `shared`/`db`, тож у чистому клоні спочатку `pnpm build` (або turbo-задача з `dependsOn: ["build"]` у T07).
- **`@scarf/scarf`** (телеметрія в `swagger-ui-dist`) явно заборонено в `allowBuilds` (`false`). Інакше `pnpm install` знову завершувався з кодом 1.
  `swagger-ui-dist` встановлюється як залежність `@nestjs/swagger`, але UI не реєструється (`ui: false`).
- Swagger сам додає тег `Health` (з назви контролера) і `operationId: HealthController_get`. Від цих назв залежатимуть імена в клієнті (T07).
- **Після ревʼю T06 (для T07 або першої фічі):**
  - Описати в OpenAPI формат помилок `{ error: { code, message, details? } }`: спільна zod-схема помилки в `shared`
    і глобальні відповіді 4xx/5xx. Інакше згенерований клієнт не матиме типу помилки.
  - Прибрати шум з документа (`info.contact: {}`, `servers: []`, `tags: []`), якщо `openapi.json` комітимемо.

## T07
- **Знімок комітимо.** `packages/api-client/openapi.json` і `src/generated/schema.ts` у git, збірка `api-client` не потребує api чи БД.
  Єдиний шлях оновлення: `pnpm api:generate` з кореня (`turbo build --filter=@toy-shop/api^...` → `openapi:export` → `generate`).
  Повторний запуск не дає диффу (перевірено). `apps/api/openapi.json` з `.gitignore` прибрано, експорт пише одразу в `packages/api-client/`.
- **Env для експорту.** `openapi:export` запускає `node --env-file=openapi-export.env --env-file-if-exists=../../.env`:
  спершу заглушки з `apps/api/openapi-export.env` (закомічено), потім `.env`, якщо він є. Змінні з оточення мають пріоритет над обома.
  У CI (T12) нічого задавати не треба: документ від env не залежить (перевірено: з самими заглушками вихід ідентичний).
- **Peer-попередження:** `openapi-typescript` 7.13 має peer `typescript ^5.x`, у нас 6.0.3 (ADR-0013). Генерація працює, типи коректні.
- **Banner.** CLI `openapi-typescript` не має опції banner, тому `scripts/add-banner.mjs` дописує рядок після генерації.
- **`.prettierignore`** додано: згенеровані файли api-client, `dist`, кеші, lockfile, `packages/db/migrations/`.
- **Шум у документі прибрано** (`info.contact: {}`, `servers: []`, `tags: []`) у `buildOpenApiDocument`. `components.schemas: {}` лишився.
- **Відкрито:**
  - Тип помилки `{ error: { code, message, details? } }` у документі ще не описано (див. ревʼю T06), тож `error` у клієнті для 4xx/5xx
    типізовано лише там, де відповідь описано явно (зараз 503 health).
  - Схема health інлайниться, іменованого `components['schemas']['HealthResponse']` немає. Якщо фронтам потрібен іменований тип,
    додати `.meta({ id })` у `shared`.
  - Під час експорту ioredis пише WARN про зʼєднання з Redis. На результат не впливає.

## T08
- **Версії:** `tailwindcss` 4.3.5 (peer `^4` + dev), `tw-animate-css` 1.5.0, `class-variance-authority` 0.7.1, `radix-ui` 1.9.1
  (`Slot` з `@radix-ui/react-slot` 1.5.4), `clsx` 2.1.1, `tailwind-merge` 3.7.3. Шаблон компонентів звірено з `shadcn@4.24.1`
  (`add button --diff` відрізняється лише імпортами `cn`/`React` і явним типом `ButtonProps`).
- **CSS віддається з `src`:** `exports["./styles.css"]` → `src/styles/globals.css`, без копіювання в `dist`. Файл сам робить
  `@import "tailwindcss"` і `@source "../"`, тож застосунок імпортує лише його (README пакета).
- **`shadcn/tailwind.css` не підключено.** Поточний CLI для `new-york-v4` додає `@import "shadcn/tailwind.css"` і devDependency `shadcn`
  (+175 пакетів у lockfile). Для Button він не потрібен. Коли знадобляться компоненти з варіантами `data-open`/`data-closed`
  (accordion, dialog тощо), додати `shadcn` у devDependencies і цей імпорт або перенести потрібні `@custom-variant` вручну.
- **Реєстр shadcn тепер імпортує `cn` з npm-пакета `cn`**, а не з `lib/utils`. За T08 `cn` = `clsx` + `tailwind-merge`.
  Після кожного `shadcn add` імпорт треба виправити вручну (README пакета).
- **`paths` у `packages/ui/tsconfig.json`** (`@toy-shop/ui/*` → `src/*`) потрібні лише shadcn CLI для aliases. `tsc` прийме
  alias-імпорт, але зібраний JS з ним не запуститься. Варто заборонити такі імпорти правилом ESLint (`no-restricted-imports`) у T11.
- **RSC.** `Button` без `'use client'`. `Slot` використовує лише `useCallback`, `cloneElement`, `forwardRef`, вони є в
  react-server збірці React. Остаточно перевірити рендер у Server Component у T09.
- **Node ESM.** `dist/index.js` імпортується через Node 24 (self-reference `@toy-shop/ui`) і рендериться `react-dom/server`.
- **Після ревʼю T08:**
  - `@source` у `globals.css` звужено до `../components`, щоб Tailwind не сканував тести. Поле `files` у package.json прибрано:
    пакет private і використовується лише через workspace.
  - **Для T09/T10:** версії `tailwindcss` (резолвиться з `packages/ui`) і `@tailwindcss/postcss` у застосунках мають збігатися
    до мінорної. Зафіксувати однакові версії або pnpm catalog.
  - **Для T11:** заборонити alias-імпорти `@toy-shop/ui/*` всередині пакета правилом `no-restricted-imports`.
  - `radix-ui` (метапакет) можна замінити на `@radix-ui/react-slot`, поки інших примітивів немає.
  - CSS (`./styles.css`) віддається з `src`, а не з `dist`. Це свідомий виняток з ADR-0013, бо ADR стосується JS і `.d.ts`.
