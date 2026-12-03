#!/usr/bin/env bash
# PostToolUse: форматує щойно змінений файл Prettier'ом.
# Ніколи не блокує агента: помилки форматування ігноруються.

input="$(cat)"
file="$(printf '%s' "$input" | node -e '
  let s = ""; process.stdin.on("data", d => s += d).on("end", () => {
    try { const j = JSON.parse(s); process.stdout.write(j.tool_input?.file_path ?? ""); } catch {}
  });')"

[ -z "$file" ] || [ ! -f "$file" ] && exit 0

case "$file" in
  *.ts|*.tsx|*.js|*.jsx|*.json|*.css|*.md|*.yml|*.yaml)
    cd "$CLAUDE_PROJECT_DIR" || exit 0
    [ -d node_modules ] && pnpm exec prettier --write --log-level silent "$file" >/dev/null 2>&1
    ;;
esac
exit 0
