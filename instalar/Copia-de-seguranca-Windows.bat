@echo off
rem Guarda uma cópia de tudo (contas, marca e carrosséis) na pasta "copias". O app precisa estar aberto.
chcp 65001 >nul
cd /d "%~dp0"
if not exist copias mkdir copias
for /f %%d in ('powershell -NoProfile -Command "Get-Date -Format yyyy-MM-dd-HHmm"') do set DATA=%%d
docker compose exec -T banco pg_dump -U studio --clean --if-exists studio > "copias\copia-%DATA%.sql"
if errorlevel 1 (
  del "copias\copia-%DATA%.sql"
  echo Não foi possível. Abra o app com Abrir-no-Windows e tente de novo.
) else (
  echo Cópia salva em: %cd%\copias\copia-%DATA%.sql
)
pause
