#!/usr/bin/env bash
# Stop: перед тим як агент завершить відповідь, перевіряємо типи.
# Якщо typecheck падає — exit 2: агент отримує помилки і має їх виправити.

input="$(cat)"
active="$(printf '%s' "$input" | node -e '
  let s = ""; process.stdin.on("data", d => s += d).on("end", () => {
    try { process.stdout.write(String(JSON.parse(s).stop_hook_active ?? false)); } catch { process.stdout.write("false"); }
  });')"

# Захист від нескінченного циклу: якщо агент уже виправляє після цього хука — пропускаємо.
[ "$active" = "true" ] && exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0
[ -d node_modules ] || exit 0

# Беремо версію Node з .nvmrc, якщо nvm є (у PATH може бути інший Node, наприклад з Homebrew).
NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [ -f .nvmrc ] && [ -s "$NVM_DIR/nvm.sh" ]; then
  # shellcheck source=/dev/null
  . "$NVM_DIR/nvm.sh" --no-use && nvm use --silent >/dev/null 2>&1
fi

# Перевіряємо лише якщо є незакомічені зміни в коді.
[ -z "$(git status --porcelain -- apps packages 2>/dev/null)" ] && exit 0

if ! output="$(pnpm -s typecheck 2>&1)"; then
  echo "typecheck не пройшов. Виправ помилки перед завершенням:" >&2
  echo "$output" | tail -n 60 >&2
  exit 2
fi
exit 0
