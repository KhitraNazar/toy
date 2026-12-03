---
name: new-api-module
description: Створює новий модуль NestJS у apps/api за конвенціями проєкту. Використовуй, коли план вимагає нового модуля бекенду.
---

# Новий модуль API

1. Переконайся, що модуль є в `docs/architecture.md` (таблиця модулів). Якщо ні — зупинись: спочатку оновити
   архітектуру (і, можливо, ADR) разом із людиною.
2. Створи структуру:
   ```
   apps/api/src/modules/<name>/
     <name>.module.ts
     <name>.service.ts
     <name>.repository.ts
     <name>.controller.ts          # якщо є публічні ендпоінти
     <name>.admin.controller.ts    # якщо є адмін-ендпоінти
     dto/
     <name>.service.spec.ts
   ```
3. Модуль експортує лише свій `Service`. Репозиторій — приватний для модуля.
4. Репозиторій приймає опційний `tx` (транзакцію Drizzle) у методах, що можуть бути частиною чужої транзакції.
5. DTO — zod-схеми; спільні з фронтом — у `packages/shared`.
6. Публічні маршрути `/api/v1/<name>`, адмінські `/api/admin/<name>` з `AdminGuard`.
7. Зареєструй модуль в `app.module.ts`.
8. Додай рядок у таблицю модулів `docs/architecture.md`, якщо змінились залежності.
