#!/bin/bash
# Pone en marcha la versión de su carpeta. Las imágenes ya están en la máquina. Si algo no responde, vuelve la anterior
# entera: programa, configuración y ajustes.
. "$(dirname "$0")/comun.sh"

nueva=$(basename "$CARPETA")
anterior=$(readlink -f actual 2> /dev/null || true)
mkdir -p datos/db datos/certificados estado
chmod 755 estado
# La entrada corre sin más permisos que los de este fichero.
chmod 644 "$CARPETA/Caddyfile"

# Se crea aquí y no sale de la máquina.
[ -s clave-db ] || openssl rand -hex 32 > clave-db
{ cat "$CARPETA/ajustes"; echo "CLAVE_DB=$(cat clave-db)"; echo "VERSION=$nueva"; echo "CARPETA=$CARPETA"; } > "$CARPETA/.env"

# Los registros de una versión que falla pueden llevar datos de clientes y esto se ve en público: no se enseñan.
volver() {
  echo "La versión $nueva no funciona: $1. Los detalles están en la máquina, con «docker compose logs»." >&2
  if [ -d "$anterior" ]; then
    compose logs --no-color --tail 500 > "$AQUI/ultimo-fallo.log" 2>&1 || true
    CARPETA=$anterior
    compose up -d --wait --wait-timeout 180 --remove-orphans && echo "Vuelve la $(basename "$anterior")." >&2
  fi
  exit 1
}

compose run --rm --no-deps -T entrada caddy validate --config /etc/caddy/Caddyfile < /dev/null > /dev/null 2>&1 ||
  volver 'la configuración de la entrada no es válida'

# Las migraciones no se deshacen: antes de tocar nada, una copia aparte.
if [ -d "$anterior" ]; then "$anterior/copia.sh" antes-de-publicar; fi

# Van en un paso propio, con la versión anterior en marcha, para que una larga no se corte a medias.
compose up -d --wait --wait-timeout 180 db || volver 'la base de datos no arranca'
compose run --rm --no-deps -T servicio node node_modules/@landu/db/dist/cjs/migrate.js < /dev/null > /dev/null 2>&1 ||
  volver 'la base de datos no se ha podido actualizar'

compose up -d --wait --wait-timeout 180 --remove-orphans || volver 'no arranca'
compose exec -T entrada wget -qO /dev/null http://web:3100/ < /dev/null || volver 'la web no responde'
compose exec -T entrada wget -qO /dev/null http://servicio:4000/health < /dev/null || volver 'el servicio no responde'

ln -sfn "$CARPETA" actual
"$CARPETA/copia.sh"
"$CARPETA/vigilar.sh"

# Se guardan las tres últimas versiones, por si hay que volver.
find versiones -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' | sort -rn | cut -d' ' -f2 | tail -n +4 | while read -r v; do
  [ "$v" = "$nueva" ] && continue
  rm -rf "versiones/$v"
  docker rmi "landu-web:$v" "landu-servicio:$v" > /dev/null 2>&1 || true
done
