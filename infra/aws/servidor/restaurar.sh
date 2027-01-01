#!/bin/bash
# restaurar.sh COPIA [--si]. COPIA: horas/15, dias/03 o aparte/…, en hora UTC. Sustituye TODA la base de datos.
# Lo que había se guarda antes en «aparte/antes-de-restaurar-FECHA». Si algo falla, todo queda como estaba.
. "$(dirname "$0")/comun.sh"

f=$(mktemp -p "$AQUI" copia.XXXXXX)
trap 'rm -f "$f"' EXIT
bajar "$1.dump" "$f"
legible "$f"
compose exec -T db pg_restore -l < "$f" | grep 'Archive created at'
if [ "${2:-}" != --si ]; then
  read -rp 'Esa es la fecha de la copia. Escribe «si» para sustituir lo que hay: ' ok
  [ "$ok" = si ] || exit 1
fi

# Aparte, con la web funcionando: si la copia no entra entera, no se ha tocado nada.
sql -c 'DROP DATABASE IF EXISTS landu_nueva' -c 'CREATE DATABASE landu_nueva'
compose exec -T db pg_restore -U landu -d landu_nueva --no-owner --exit-on-error < "$f"

# Pase lo que pase a partir de aquí, la web y el servicio vuelven a arrancar.
trap 'rm -f "$f"; compose start web servicio' EXIT
compose stop web servicio
if ! "$CARPETA/copia.sh" antes-de-restaurar; then
  echo 'No se ha podido guardar lo que hay. No se ha cambiado nada.' >&2
  exit 1
fi
sql -c 'DROP DATABASE IF EXISTS landu_vieja'
# Las dos cosas o ninguna.
sql -c 'BEGIN; ALTER DATABASE landu RENAME TO landu_vieja; ALTER DATABASE landu_nueva RENAME TO landu; COMMIT'
compose up -d --wait --wait-timeout 180
trap 'rm -f "$f"' EXIT
sql -c 'DROP DATABASE landu_vieja'
echo "Restaurada la copia $1."
