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
