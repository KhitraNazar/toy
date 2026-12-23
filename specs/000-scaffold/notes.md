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

## T09
- **Версії:** `next-intl` 4.17.4 (pnpm поставив 4.17.4, а не 4.17.5, ймовірно через політику мінімального віку релізу), `zod` ^4.6.7,
  `server-only` 0.0.1. `transpilePackages` не знадобився: Next 16 (Turbopack) читає `dist` пакетів і CSS з `src/` `ui` без нього.
- **Маршрутизація.** `src/proxy.ts` (Next 16 перейменував middleware на proxy) з `createMiddleware(routing)`, `localeDetection: false`.
  `/` → 307 `/uk`. Невідома локаль `/de` не доходить до `[locale]/layout`: next-intl (`localePrefix: 'always'`) редиректить її на
  `/uk/de`, а catch-all `[locale]/[...rest]/page.tsx` віддає локалізований 404. Перевірка `hasLocale` + `notFound()` у layout лишилась
  як захист. Middleware також віддає заголовок `Link` з `hreflang` (uk, en, x-default).
- **Динамічність.** `ApiStatus` викликає `await connection()` (спосіб Next 16, сумісний із `cacheComponents`), а запит іде з
  `cache: 'no-store'` і `AbortSignal.timeout(2000)`. У `build` маршрут `/[locale]` позначено `ƒ`. Статус загорнуто в `Suspense`
  з fallback `home.apiStatus.loading`, тож заголовок сторінки не чекає API.
- **`typecheck` = `next typegen && tsc --noEmit`.** `next-env.d.ts` і `.next/types` (глобальні `PageProps`/`LayoutProps`) у git немає,
  тож у чистому клоні (CI) без `typegen` typecheck падав би.
- **`messages={null}` у `NextIntlClientProvider`.** Клієнтських компонентів з перекладами ще немає, тож повний каталог у браузер не віддаємо.
  Коли з'являться, передавати лише їхній namespace.
- **`@parcel/watcher`** (залежність next-intl для екстрактора повідомлень) додано в `allowBuilds: false`, інакше `pnpm install` завершувався з кодом 1.
- **`API_URL` додано в `passThroughEnv` для `dev`** (strict env mode turbo інакше його відфільтрує) і в `env` для `test:e2e`.
  Next читає `.env` лише з `apps/storefront/`, не з кореня, тож для `pnpm start` змінну треба задати в оточенні; за замовчуванням `http://localhost:4000`.
- **Відкрито:**
  - 404 для динамічних маршрутів SSR-иться як оболонка `<html id="__next_error__">`, а сторінку `not-found` домальовує клієнт
    з RSC-payload (статус 404, `noindex`, у браузері текст і `lang` правильні). Розібратися, чи це поведінка Next 16 для `notFound()`
    у динамічному маршруті.
  - `hreflang` у `<head>` (`alternates.languages`) не додано: для абсолютних URL потрібен `metadataBase` з публічної адреси вітрини
    (`STOREFRONT_URL`). Зробити з першою SEO-сторінкою каталогу.
  - Версії `tailwindcss` і `@tailwindcss/postcss` у storefront (`^4.3.5`) збігаються з `ui`, але не зафіксовані спільно (catalog).

## Після ревʼю T09
- **Телеметрія Next вимкнена (рішення, повторити в T10 для admin):**
  - скрипти `dev`, `build`, `start` мають префікс `NEXT_TELEMETRY_DISABLED=1 next ...`, тож вона вимкнена незалежно від оболонки й turbo;
  - `turbo.json`: `globalPassThroughEnv: ["NEXT_TELEMETRY_DISABLED"]`, щоб змінна з оточення доходила до всіх задач у strict env mode;
  - `.env.example`: `NEXT_TELEMETRY_DISABLED=1` для прямих викликів `next` (npx, IDE);
  - перевірка: `pnpm --filter @toy-shop/storefront telemetry:status` показує `Status: Disabled`, а без змінної
    `pnpm --filter @toy-shop/storefront exec next telemetry status` на цій машині показує `Enabled` (глобальне налаштування не змінювали).
  - `NEXT_TELEMETRY_DEBUG=1` для перевірки не годиться: Next 16.5 друкує події в debug-режимі ще до перевірки `isDisabled`
    (і нічого не надсилає).
  - Інлайн-змінна в скрипті працює в sh (macOS, Linux, CI). На Windows без WSL знадобиться `cross-env` або `shellEmulator: true` у pnpm.
- **`<title>` для 404.** Next 16 ігнорує `generateMetadata` у `not-found.tsx` (перевірено: title лишався з layout). Title
  `notFound.title` задає `generateMetadata` у catch-all `[locale]/[...rest]/page.tsx`, метадані резолвляться до `notFound()`.
  Для `notFound()` з інших сторінок (наприклад, товару, якого немає) title доведеться задавати так само в їхньому `generateMetadata`.
- **Matcher proxy без `api|trpc`.** У вітрини немає власних `/api`-маршрутів, тож `/apiary` теж отримує локаль (`/uk/apiary` → 404).
  Якщо колись з'являться route handlers під `/api`, matcher треба буде звузити до `api/` (зі слешем).
- `src/app/favicon.ico` з create-next-app прибрано, `apps/*/next-env.d.ts` додано в `.prettierignore`, `eslint.config.mjs` відформатовано.
- **Після повторного ревʼю T09:** прибрано `beforeEach` зі скиданням моку в групі «home page per locale», бо він конкурував
  із serial-групою «API status». У `typecheck` додано `NEXT_TELEMETRY_DISABLED=1`. Відкладено: тест таймауту в
  `api-health.spec.ts` чекає реальні 2 с; скрипти з інлайн-змінною не працюють у cmd на Windows (потрібен `cross-env`).

## T10
- **next-intl без маршрутизації.** CMS лише українською (ADR-0011): `src/i18n/request.ts` повертає `locale: 'uk'` і
  `loadMessages()`, без `routing.ts`, `proxy.ts` і сегмента `[locale]`. `/` віддає 200 без редиректу, `<html lang="uk">`.
- **Типи ключів.** `src/global.d.ts` задає `AppConfig` (`Locale: 'uk'`, `Messages` з `src/i18n/messages.ts`). Перевірено:
  `t('nope')` у `page.tsx` дає помилку TS2345 на `tsc --noEmit`.
- **Телеметрія.** Скрипти admin одразу створено з префіксом `NEXT_TELEMETRY_DISABLED=1` (за зразком вітрини), `turbo.json` і `.env.example`
  спільні з T09. `telemetry:status` показує `Disabled`.
- **404 українською (закрито).** `src/app/not-found.tsx` рендерить `notFound.title` (h1) і `notFound.description`.
  Title задає `generateMetadata` у catch-all `src/app/[...rest]/page.tsx`, який далі викликає `notFound()`
  (Next 16 ігнорує метадані `not-found.tsx`, див. T09).
- Скриншоти через Playwright MCP не робилися (інструмент недоступний агенту), сторінку перевіряє e2e.
- **Після ревʼю T10 (для T11):**
  - Тест «loadMessages() returns the uk catalog» порівнює `uk.json` сам із собою. Прибрати його або замінити перевіркою
    `request.ts` (`locale: 'uk'`).
  - Літерал `'uk'` повторюється в `layout.tsx`, `request.ts` і `global.d.ts`. Винести його в `src/i18n/locale.ts`.
  - Тип повідомлень у `global.d.ts` admin і storefront задано по-різному. Узгодити.
  - На 404 адмінки немає посилання «на головну», яке є у вітрині. Додати, коли з'явиться макет CMS.

## T11
- **Версії:** `eslint` 10.17.0, `typescript-eslint` 8.77.0 (peer `typescript <6.1.0`, у нас 6.0.3), `@eslint/js` 10.0.1,
  `@eslint-community/eslint-plugin-eslint-comments` 4.8.1, `eslint-plugin-react-hooks` 7.1.1, `globals` 17.15.1,
  `eslint-config-next` 16.5.3 (точна версія, як у `next`).
- **`@toy-shop/eslint-config`** (`src/index.js`, без збірки): `base` = `@eslint/js` recommended + `strictTypeChecked`
  (`projectService: true`) + eslint-comments recommended з `require-description`, `ban-ts-comment`
  (`@ts-expect-error` лише з описом), `reportUnusedDisableDirectives: 'error'`. Для `*.{js,mjs,cjs,jsx}`
  (eslint/postcss-конфіги, `scripts/*.mjs`) type-aware правила вимкнено (`disableTypeChecked`), бо вони не входять у TS-проєкт.
- **Налаштовані правила в `base`:** `restrict-template-expressions` з `allowNumber: true` (порти, мс і статуси в рядках),
  `no-unused-vars` з `ignoreRestSiblings: true` (omit через rest-деструктуризацію). У `api`: `no-extraneous-class`
  з `allowWithDecorator: true` (порожні класи `@Module`). Жодне правило повністю не вимкнено.
- **ADR-0001 (`api`).** `@typescript-eslint/no-restricted-imports` з regex на `*.repository` (з `.js` і без) іншого модуля.
  Файл на глибині `d` у `src/modules/<module>/` виходить зі свого модуля рівно через `d` сегментів `../`, тому на кожну глибину
  (до 5) окремий блок `files`. Власні `../<module>.repository.js` з `dto/` дозволені. Перевірено на вкладених шляхах і на `../../modules/x/...`.
- **ADR-0010 (`next`).** `next` = `eslint-config-next/core-web-vitals` + `base` + заборона `@toy-shop/db`, `drizzle-orm`, `drizzle-kit`,
  `postgres` (і підшляхи). `eslint-config-next` тепер залежність `@toy-shop/eslint-config`, із застосунків прибрано.
  `eslint-config-next/typescript` не підключено: це `tseslint.configs.recommended`, підмножина `strictTypeChecked`.
  Правила `@next/next/*` (22, у т.ч. core-web-vitals як `error`), `react-hooks/*`, `jsx-a11y/*` у застосунках лишились (`--print-config`).
  **При оновленні `next` оновлювати `eslint-config-next` у `packages/eslint-config` до тієї ж версії.**
- **`react` (`packages/ui`).** `react-hooks` `recommended-latest` (з правилами React Compiler) і заборона `@toy-shop/ui/*`.
- **Скрипт `lint` = `eslint --max-warnings 0`** у всіх 8 пакетах, щоб попередження (наприклад, jsx-a11y з eslint-config-next) не накопичувались.
  Ігнор: `dist`, `.next`, `.turbo`, `coverage` (у `base`), `migrations/**` (db), `src/generated/**` (api-client),
  `next-env.d.ts`, `test-results`, `playwright-report` (застосунки), `test/fixtures/**` (eslint-config). Конфіг-файли `*.config.ts`,
  `vitest.*`, `scripts/*` і e2e уже входили в tsconfig пакетів, `allowDefaultProject` не знадобився.
- **turbo:** `lint` з `dependsOn: ["^build"]` і `outputs: []`.
- **tsconfig Next.** `apps/storefront` і `apps/admin` тепер `extends: ../../tsconfig.base.json`. Лишились специфічні для Next опції:
  `lib` з DOM, `allowJs`, `noEmit`, `jsx`, `incremental`, плагін `next`, `paths`; `declaration`/`sourceMap` вимкнено (noEmit).
  Додались `noUncheckedIndexedAccess`, `noImplicitOverride`, `target: ES2023`. `next build` і `next typegen` tsconfig не переписують,
  typecheck зелений.
- **Виправлено 88 порушень** (поведінку не змінено): api 65 (src 9, тести 56), storefront 18, admin 2, shared 1, db 1, api-client 1.
  - `createApp` повертає `HttpApp = INestApplication<http.Server>`, тож `request(app.getHttpServer())` у тестах типізовано без `any`.
  - `AllExceptionsFilter` порівнює статус з `const INTERNAL_SERVER_ERROR: number` замість enum (`no-unsafe-enum-comparison`).
  - У тестах `res.body` приводиться до `ErrorBody`, `expect.any(...)` до `unknown`; `delete obj[key]` замінено на rest-деструктуризацію;
    `async` без `await` замінено на `Promise.resolve`/`Promise.reject`. Перевірки тестів не змінювались.
  - Точкові `eslint-disable` з причиною: `no-unsafe-class-instance-assignment` у `createApp` (Nest оголошує опції класом,
    а документує обʼєкт-літерал); `no-unnecessary-condition` на `x?.close()` в `afterAll` (10 місць у `health.e2e-spec.ts` і
    `client.test.ts` db: змінна не задана, якщо `beforeAll` упав); `no-deprecated` для next-intl (див. нижче).
- **Відкрито:**
  - **next-intl `setRequestLocale` і `requestLocale` позначено deprecated** на користь `next/root-params`. Три точкові disable
    (`[locale]/layout.tsx`, `[locale]/page.tsx`, `i18n/request.ts`). Міграція змінює поведінку, окрема задача.
  - **`@toy-shop/db` subpath-таблиці не покрито.** Коли таблиці зʼявляться в `packages/db` (наприклад, `@toy-shop/db/schema/inventory`),
    правило ADR-0001 у `api` має забороняти модулю імпорт чужих таблиць із пакета (див. «Після ревʼю T11»).
  - Межі модулів перевіряються до глибини 5 під `src/modules/<module>/` (`MAX_MODULE_DEPTH`).
  - Пункти після ревʼю T10 для admin (тест `loadMessages`, літерал `'uk'`, тип повідомлень у `global.d.ts`, посилання на 404)
    не стосуються лінту і лишаються відкритими. `loadMessages` лише перестав бути `async` (повертає `Promise.resolve(uk)`).
- **Після ревʼю T11:**
  - Правило ADR-0001 обмежено чужими `*.repository`. Таблиці живуть у `packages/db/src/schema/<module>.ts` і доступні через
    `@toy-shop/db`, тож обхід через `@toy-shop/db` лінт поки не ловить. Вирішити, коли з'являться перші таблиці:
    subpath-експорти за модулями або правило на імена таблиць.
  - Плагін `@typescript-eslint` реєструється і в `typescript-eslint`, і в `eslint-config-next` (`next/typescript` всередині
    core-web-vitals). Вони мають резолвитися в одну версію, інакше ESLint впаде з «Cannot redefine plugin».
  - Unmet peer `eslint@10` для `eslint-plugin-import`, `jsx-a11y`, `react` (від `eslint-config-next`). Працює, стежити при оновленнях.
  - `src/index.d.ts` у eslint-config написано вручну, з `index.js` його ніщо не звіряє. Варто ввімкнути `checkJs`.
  - Конфіг `react` (ui) свідомо містить лише `react-hooks`. `eslint-plugin-react` і `jsx-a11y` додати, коли в ui з'явиться розмітка з a11y-ризиками.
  - **Виправлення правила ADR-0001.** Прибрано `*.schema` (таблиці не живуть під `modules/`). Сегмент модуля в regex тепер
    `(?!\.\.)[^/]+`: раніше `[^/]+` захоплював `..`, і `../../common/x.repository.js` хибно заборонявся.
  - **Рішення: вихід із модуля й повернення в нього заборонено.** `no-restricted-imports` не знає назви поточного модуля, тому
    `../catalog/catalog.repository.js` з `catalog/` теж помилка (стильове правило). Усередині модуля імпорти відносні й не виходять
    за його теку. Тест «rejects leaving the module to import its own repository» замінив «allows its own repository addressed through
    the module folder» (рішення координатора, фікстура та сама). Повідомлення правила: «Do not import another module's repository
    (ADR-0001); inside a module, import its files relatively without leaving the module folder.»

## T12
- **CI: `.github/workflows/ci.yml`.** Тригери `pull_request` і `push` у `main`, `concurrency` скасовує попередній запуск
  того ж PR/гілки, `permissions: contents: read`, `persist-credentials: false` у checkout. Один job `check` (ubuntu-latest,
  25 хв) з services `postgres:17` (user/пароль/БД `toyshop`, як у `docker-compose.yml`, healthcheck `pg_isready`) і
  `redis:7` (healthcheck `redis-cli ping`). Env рівня job: `DATABASE_URL`, `REDIS_URL`, `API_PORT` як у `.env.example`,
  плюс `NEXT_TELEMETRY_DISABLED`, `TURBO_TELEMETRY_DISABLED`, `DO_NOT_TRACK`. Кроки: install `--frozen-lockfile` →
  `db:migrate` → `lint` → `typecheck` → `test` → `api:generate` → `git diff --exit-code` і порожній `git status --porcelain`
  (помилка «run pnpm api:generate and commit»). Кожен крок має `timeout-minutes`.
- **Окремого `pnpm build` немає:** `lint`/`typecheck`/`test` тягнуть `^build` через turbo, `db:migrate` запускає TS через tsx.
- **Версії actions.** `actions/checkout@v7` і `actions/setup-node@v7` (першосторонні GitHub, мажорні теги, актуальні на 2026-12);
  `pnpm/action-setup` (сторонній) зафіксовано на SHA `73e46992…` з коментарем `# v6.1.1`: стороннім actions мажорний тег
  можна переписати, тому SHA (рекомендація GitHub security hardening). Версію pnpm action бере з `packageManager`.
  Оновлювати вручну або через Dependabot (`package-ecosystem: github-actions`), якого поки немає.
- **Виправлено: `lint` у storefront і admin тепер `next typegen && eslint`.** У чистому клоні немає `next-env.d.ts` і
  `.next/types`, тож глобальні `PageProps`/`LayoutProps` ставали error-типом і `no-unsafe-assignment` падав на 4 місцях
  у storefront (локально проходило лише тому, що `.next/types` уже згенеровано). Те саме, що зроблено для `typecheck` у T09.
  Admin поки таких типів не використовує, змінено для однаковості. `next typegen` ідемпотентний, паралельний запуск
  з `typecheck` безпечний.
- **Перевірено імітацією на чистому клоні** (без `.env`, env як у workflow, Postgres/Redis з `docker compose`): усі кроки з кодом 0,
  diff і status порожні. Перевірку диффу протестовано і на зміненому, і на новому невідстеженому файлі в `src/generated/` (exit 1).
  `actionlint` (rhysd/actionlint, зі shellcheck): без зауважень.
- **Пропозиції на потім:**
  - **Окремий job e2e (Playwright)** для storefront і admin: `needs: check`, `pnpm exec playwright install --with-deps chromium`
    з кешем `~/.cache/ms-playwright` за версією Playwright, `pnpm test:e2e` (turbo, `API_URL`), артефакт `playwright-report`
    при падінні. Для storefront потрібен запущений api (або мок `API_URL`), тож job має підняти ті самі services.
  - Кеш turbo між запусками (`actions/cache` для `.turbo/cache` або remote cache). Зараз кожен запуск збирає все з нуля (~40 с локально).
  - `pnpm format:check` у CI, коли репо буде повністю відформатовано (див. T01).
  - Dependabot для `github-actions`, щоб оновлювати SHA/теги.
  - Тести api/db пишуть у ту саму БД `toyshop`, що мігрує CI; у CI вона одноразова, але локально лишається пункт про `toyshop_test` (T03).
- **Після ревʼю T12:**
  - `cancel-in-progress` лише для PR, тож запуски на `main` не скасовуються.
  - Образи сервісів `postgres:17-alpine` і `redis:7-alpine`, як у `docker-compose.yml`.
  - Повідомлення про брудне дерево загальніше (не лише `api:generate`).
  - **AC9 не відмічено:** workflow перевірено actionlint і імітацією на чистому клоні, але на GitHub він ще не запускався
    (немає remote). Відмітити після першого зеленого запуску на PR.
- **Перевірка AC3–AC6 наживо (2026-12-23):** `pnpm dev` піднімає api :4000 (`/api/health` → 200 ok), storefront :3000
  (`/` → 307 `/uk`, статус «API працює», `/en` — «Toy Shop») і admin :3001 («Toy Shop CMS»).
