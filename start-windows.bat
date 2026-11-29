@echo off
chcp 65001 >nul
cd /d "%~dp0"

echo Запуск Edu-Desk на http://localhost:8085 ...
start "" "http://localhost:8085"
node "%~dp0local-server.mjs"
pause
