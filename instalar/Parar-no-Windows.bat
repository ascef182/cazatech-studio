@echo off
rem Desliga o app. Os seus carrosséis continuam guardados.
chcp 65001 >nul
cd /d "%~dp0"
docker compose stop
echo CazaTech Studio desligado.
pause
