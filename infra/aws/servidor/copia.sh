#!/bin/bash
# Copia la base de datos fuera de la máquina. Cada hora: quedan las 24 últimas horas y los 31 últimos días, en hora UTC.
# Los nombres se repiten, así que lo antiguo se sustituye solo. Con un nombre, guarda una copia aparte con su fecha.
. "$(dirname "$0")/comun.sh"

f=$(mktemp -p "$AQUI" copia.XXXXXX)
trap 'rm -f "$f"' EXIT
compose exec -T db pg_dump -U landu -Fc landu < /dev/null > "$f"
# Si no se puede leer, no sustituye a una buena.
legible "$f"

if [ $# -gt 0 ]; then
  nombre="aparte/$1-$(date -u +%Y%m%d-%H%M%S)"
  subir "$f" "$nombre.dump"
  echo "Copia guardada en $nombre"
  exit 0
fi
subir "$f" "horas/$(date -u +%H).dump"
subir "$f" "dias/$(date -u +%d).dump"
touch estado/ultima-copia

# Las copias aparte llevan datos personales: tampoco se guardan más de un mes.
case $DESTINO in
  s3://*)
    limite=$(date -u -d '31 days ago' +%Y-%m-%d)
    aws s3 ls "$DESTINO/aparte/" | awk -v l="$limite" '$1 < l && NF == 4 { print $4 }' | while read -r n; do
      aws s3 rm --only-show-errors "$DESTINO/aparte/$n"
    done || true
    ;;
esac
