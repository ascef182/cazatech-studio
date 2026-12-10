#!/bin/bash
# Dois cliques: instala na primeira vez e abre o CazaTech Studio.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"

parar() { echo; echo "$1"; echo; read -r -p "Aperte Enter para fechar."; exit 1; }

if ! command -v docker >/dev/null; then
  open "https://www.docker.com/products/docker-desktop/"
  parar "Falta o Docker Desktop. Instale pela página que abriu e rode este arquivo de novo."
fi
if ! docker info >/dev/null 2>&1; then
  echo "Abrindo o Docker…"
  open -a Docker
  for _ in $(seq 1 90); do docker info >/dev/null 2>&1 && break; sleep 2; done
  docker info >/dev/null 2>&1 || parar "O Docker não respondeu. Abra o Docker Desktop, espere ficar pronto e tente de novo."
fi

# Segredos criados uma vez só, neste computador. Não apague nem compartilhe o arquivo .env.
if [ ! -f .env ]; then
  (umask 077; printf 'SEGREDO_DE_SESSAO=%s\nSENHA_DO_BANCO=%s\n' "$(openssl rand -hex 32)" "$(openssl rand -hex 24)" > .env)
fi

echo "Preparando o CazaTech Studio. Na primeira vez demora alguns minutos e precisa de internet."
docker compose up -d --build --wait || parar "Algo não deu certo. Copie as mensagens acima e peça ajuda."
open "http://localhost:4600"
echo
echo "Pronto: http://localhost:4600"
echo "Pode fechar esta janela. O app continua aberto enquanto o Docker estiver ligado."
