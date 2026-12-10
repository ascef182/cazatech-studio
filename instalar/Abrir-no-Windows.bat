@echo off
rem Dois cliques: instala na primeira vez e abre o CazaTech Studio.
chcp 65001 >nul
cd /d "%~dp0"

where docker >nul 2>nul
if errorlevel 1 (
  start "" "https://www.docker.com/products/docker-desktop/"
  echo Falta o Docker Desktop. Instale pela página que abriu e rode este arquivo de novo.
  pause
  exit /b 1
)
docker info >nul 2>nul
if errorlevel 1 (
  echo Abra o Docker Desktop, espere ficar pronto e rode este arquivo de novo.
  pause
  exit /b 1
)

rem Segredos criados uma vez só, neste computador. Não apague nem compartilhe o arquivo .env.
if not exist .env powershell -NoProfile -Command "$g=[Security.Cryptography.RandomNumberGenerator]::Create(); function s($n){$b=New-Object byte[] $n; $g.GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') })}; Set-Content -Encoding ascii -Path .env -Value @(('SEGREDO_DE_SESSAO=' + (s 32)), ('SENHA_DO_BANCO=' + (s 24)))"

echo Preparando o CazaTech Studio. Na primeira vez demora alguns minutos e precisa de internet.
docker compose up -d --build --wait
if errorlevel 1 (
  echo Algo não deu certo. Copie as mensagens acima e peça ajuda.
  pause
  exit /b 1
)
start "" "http://localhost:4600"
echo Pronto: http://localhost:4600
echo Pode fechar esta janela. O app continua aberto enquanto o Docker estiver ligado.
pause
