# @toy-shop/ui

Спільні UI-компоненти (shadcn/ui, стиль `new-york`, базовий колір `neutral`) і тема Tailwind CSS v4.

## Підключення в застосунку (Next.js)

1. Залежності застосунку: `"@toy-shop/ui": "workspace:*"`, а також `tailwindcss@^4` і `@tailwindcss/postcss`
   (`postcss.config.mjs`: `plugins: { "@tailwindcss/postcss": {} }`).
2. Кореневий CSS застосунку (наприклад, `src/app/globals.css`) містить лише:

   ```css
   @import '@toy-shop/ui/styles.css';
   ```

   Цей файл уже робить `@import "tailwindcss"`, підключає `tw-animate-css`, тему (CSS-змінні shadcn, `@theme inline`,
   варіант `dark`) і `@source` на вихідники пакета. Окремо `@import "tailwindcss"` у застосунку не потрібен.
   Класи з файлів самого застосунку Tailwind знаходить автоматично (від кореня застосунку).

3. Імпортуй CSS один раз у кореневому layout: `import './globals.css';`.
4. Компоненти: `import { Button, buttonVariants, cn } from '@toy-shop/ui';`.
   `Button` не має `'use client'` і працює в Server Components. `onClick` та інші обробники передавай лише з клієнтських компонентів.

## Збірка

- `pnpm --filter @toy-shop/ui build` збирає `src` у `dist/` (`tsc`, JS і `.d.ts`, без тестів, ADR-0013).
- `pnpm --filter @toy-shop/ui dev` запускає ту саму збірку у watch-режимі.
- `@toy-shop/ui/styles.css` віддається з `src/styles/globals.css` без збірки.

## Нові компоненти через shadcn CLI

```bash
cd packages/ui
pnpm dlx shadcn@latest add <component>
```

`components.json` спрямовує файли в `src/components`, а `tsconfig.json` має `paths` (`@toy-shop/ui/*` → `src/*`) лише для того, щоб CLI знайшов aliases.
Після `add` виправ згенерований файл:

- `import { cn } from "cn"` (або `@toy-shop/ui/lib/utils`) заміни на `import { cn } from '../lib/utils.js';`
  і прибери пакет `cn` із залежностей, якщо CLI його додав;
- усі відносні імпорти пиши з `.js`, alias-імпортів `@toy-shop/ui/...` у коді не лишай: після `tsc` вони не працюють;
- додай експорт у `src/index.ts`;
- якщо компоненту потрібні хуки або обробники подій, додай `'use client'` першим рядком (`tsc` директиву зберігає).
