@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"

echo ==========================================
echo   Edu-Desk - Установка для Windows 10/11
echo ==========================================
echo.

where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [1/3] Node.js не найден. Пробуем установить через winget...
  where winget >nul 2>&1
  if %errorlevel% equ 0 (
    winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
    set "PATH=%ProgramFiles%\nodejs;%PATH%"
  ) else (
    echo ОШИБКА: Установите Node.js LTS с сайта https://nodejs.org/ и запустите этот файл снова.
    pause
    exit /b 1
  )
) else (
  echo [1/3] Node.js найден.
)

where node >nul 2>&1
if %errorlevel% neq 0 (
  echo Перезапустите командную строку или компьютер после установки Node.js и запустите install-windows.bat снова.
  pause
  exit /b 1
)

echo [2/3] Проверка зависимостей...
if exist package.json (
  call npm install --no-audit --no-fund
)

echo [3/3] Создание ярлыка на рабочем столе...
powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $s = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Edu-Desk.lnk'); $s.TargetPath = '%~dp0start-windows.bat'; $s.WorkingDirectory = '%~dp0'; $s.Save()" >nul 2>&1

echo.
echo Установка завершена! Запускаем доску...
call "%~dp0start-windows.bat"
