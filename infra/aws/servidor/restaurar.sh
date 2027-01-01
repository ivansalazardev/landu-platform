#!/bin/bash
# restaurar.sh horas/15 | dias/03 | antes-de-publicar. Sustituye TODA la base de datos por esa copia.
# Lo que había queda guardado en «antes-de-restaurar».
. "$(dirname "$0")/comun.sh"

f=$(mktemp -p "$AQUI" copia.XXXXXX)
trap 'rm -f "$f"' EXIT
bajar "$1.dump" "$f"
legible "$f"

compose stop web servicio
[ "$1" = antes-de-restaurar ] || ./copia.sh antes-de-restaurar
compose exec -T db psql -qU landu -d postgres -v ON_ERROR_STOP=1 \
  -c 'DROP DATABASE landu WITH (FORCE)' -c 'CREATE DATABASE landu'
compose exec -T db pg_restore -U landu -d landu --no-owner --exit-on-error < "$f"
compose up -d --wait --wait-timeout 180
echo "Restaurada la copia $1."
