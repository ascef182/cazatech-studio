#!/bin/bash
# Guarda uma cópia de tudo (contas, marca e carrosséis) na pasta "copias". O app precisa estar aberto.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
mkdir -p copias
arquivo="copias/copia-$(date +%Y-%m-%d-%H%M).sql"
if (umask 077; docker compose exec -T banco pg_dump -U studio --clean --if-exists studio > "$arquivo"); then
  echo "Cópia salva em: $PWD/$arquivo"
else
  rm -f "$arquivo"
  echo "Não foi possível. Abra o app com Abrir-no-Mac e tente de novo."
fi
read -r -p "Aperte Enter para fechar."
