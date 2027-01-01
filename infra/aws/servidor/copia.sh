#!/bin/bash
# Copia la base de datos fuera de la máquina. Cada hora: quedan las 24 últimas horas y los 31 últimos días.
# Los nombres se repiten, así que lo antiguo se sustituye solo y no hay nada que borrar.
. "$(dirname "$0")/comun.sh"

f=$(mktemp -p "$AQUI" copia.XXXXXX)
trap 'rm -f "$f"' EXIT
compose exec -T db pg_dump -U landu -Fc landu > "$f"
# Si no se puede leer, no sustituye a una buena.
legible "$f"

subir "$f" "${1:-horas/$(date -u +%H)}.dump"
[ $# -gt 0 ] || subir "$f" "dias/$(date -u +%d).dump"
touch estado/ultima-copia
