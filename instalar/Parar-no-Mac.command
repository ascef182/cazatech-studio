#!/bin/bash
# Desliga o app. Os seus carrosséis continuam guardados.
cd "$(dirname "$0")" || exit 1
PATH="$PATH:/usr/local/bin:/opt/homebrew/bin"
docker compose stop && echo "CazaTech Studio desligado."
