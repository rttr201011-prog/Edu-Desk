#!/usr/bin/env bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$DIR"

echo "=========================================="
echo "  Edu-Desk — Установка для Linux"
echo "=========================================="

if ! command -v node >/dev/null 2>&1; then
  echo "[1/3] Node.js не найден. Устанавливаем..."
  if command -v apt-get >/dev/null 2>&1; then
    sudo apt-get update && sudo apt-get install -y nodejs npm
  elif command -v dnf >/dev/null 2>&1; then
    sudo dnf install -y nodejs npm
  elif command -v pacman >/dev/null 2>&1; then
    sudo pacman -Sy --noconfirm nodejs npm
  else
    echo "Установите Node.js (https://nodejs.org/) вручную и запустите скрипт снова."
    exit 1
  fi
else
  echo "[1/3] Node.js найден: $(node -v)"
fi

echo "[2/3] Подготовка скрипта запуска и ярлыка..."
chmod +x "$DIR/install-linux.sh"

cat > "$DIR/start-linux.sh" <<EOF
#!/usr/bin/env bash
cd "$DIR"
(sleep 1 && command -v xdg-open >/dev/null 2>&1 && xdg-open "http://localhost:8085") >/dev/null 2>&1 &
exec node "$DIR/local-server.mjs"
EOF
chmod +x "$DIR/start-linux.sh"

mkdir -p "$HOME/.local/share/applications"
cat > "$HOME/.local/share/applications/edu-desk.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Edu-Desk
Comment=Интерактивная электронная доска
Exec=$DIR/start-linux.sh
Icon=$DIR/public/icon.svg
Terminal=true
Categories=Education;Utility;
EOF

echo "[3/3] Установка завершена! Запускаем Edu-Desk на http://localhost:8085 ..."
exec "$DIR/start-linux.sh"
