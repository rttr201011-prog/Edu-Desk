# Edu-Desk (EduBoard Pro)

Интерактивная электронная доска для учёбы и преподавания.

## Локальная установка и запуск

Доска работает локально на порту `8085` (`http://localhost:8085`) без необходимости в облачном сервере.

### Windows 10 / 11
1. Скачайте и распакуйте архив с репозиторием.
2. Запустите файл **`install-windows.bat`** двойным кликом.
   - Скрипт автоматически проверит/установит Node.js LTS (через `winget`), создаст ярлык **Edu-Desk** на рабочем столе и откроет доску в браузере.
3. В дальнейшем запускайте доску через ярлык на рабочем столе или файл **`start-windows.bat`**.

### Linux
1. Откройте терминал в папке с доской и выполните:
   ```bash
   chmod +x install-linux.sh
   ./install-linux.sh
   ```
   - Скрипт проверит/установит Node.js, создаст `start-linux.sh` и ярлык в меню приложений (`Edu-Desk`), после чего откроет `http://localhost:8085`.

### Android (через Termux)
1. Установите приложение **Termux** (рекомендуется версия с F-Droid).
2. В Termux скачайте репозиторий и запустите установщик:
   ```bash
   pkg update -y && pkg install -y git nodejs-lts
   git clone https://github.com/rttr201011-prog/Edu-Desk.git
   cd Edu-Desk
   chmod +x install-android.sh
   ./install-android.sh
   ```
3. Откройте в браузере на телефоне или планшете адрес: `http://localhost:8085`.

## Запуск через Cloudflare Wrangler (для разработки / деплоя)
```bash
npm install
npm run dev
```
