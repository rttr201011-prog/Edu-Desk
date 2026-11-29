#!/data/data/com.termux/files/usr/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

echo "=========================================="
echo "  Edu-Desk — Установка для Android (Termux)"
echo "=========================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[1/2] Устанавливаем Node.js..."
  pkg update -y && pkg install -y nodejs-lts
else
  echo "[1/2] Node.js найден: $(node -v)"
fi

chmod +x "$DIR/install-android.sh"

echo "[2/2] Запуск Edu-Desk на http://localhost:8085 ..."
if command -v termux-open-url >/dev/null 2>&1; then
  (sleep 1 && termux-open-url "http://localhost:8085") &
fi

exec node "$DIR/local-server.mjs"
