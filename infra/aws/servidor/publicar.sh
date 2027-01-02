#!/bin/bash
# Pone en marcha la versión de su carpeta. Las imágenes ya están en la máquina. Si algo no responde, vuelve la anterior
# entera: programa, configuración y ajustes.
. "$(dirname "$0")/comun.sh"

nueva=$(basename "$CARPETA")
anterior=$(readlink -f actual 2> /dev/null || true)
mkdir -p datos/db datos/certificados datos/firmas estado
chmod 755 estado
"$CARPETA/credenciales.sh"
# La entrada corre sin más permisos que los de este fichero.
chmod 644 "$CARPETA/Caddyfile"

# Se crea aquí y no sale de la máquina.
[ -s clave-db ] || openssl rand -hex 32 > clave-db
{ cat "$CARPETA/ajustes"; echo "CLAVE_DB=$(cat clave-db)"; echo "VERSION=$nueva"; echo "CARPETA=$CARPETA"; } > "$CARPETA/.env"

# Se guardan las tres últimas versiones, por si hay que volver, y siempre la que está en marcha.
limpiar() {
  find versiones -mindepth 1 -maxdepth 1 -type d -printf '%T@ %f\n' | sort -rn | cut -d' ' -f2 | tail -n +4 | while read -r v; do
    [ "$AQUI/versiones/$v" = "$(readlink -f actual)" ] && continue
    rm -rf "versiones/$v"
    docker rmi "landu-web:$v" "landu-servicio:$v" > /dev/null 2>&1 || true
  done
}

# Los registros de una versión que falla pueden llevar datos de clientes y esto se ve en público: se quedan en la máquina.
fallo=$AQUI/ultimo-fallo.log
: > "$fallo"
volver() {
  echo "La versión $nueva no funciona: $1. Los detalles están en la máquina, en $fallo." >&2
  compose logs --no-color --tail 500 >> "$fallo" 2>&1 || true
  if [ -d "$anterior" ]; then
    CARPETA=$anterior
    compose up -d --wait --wait-timeout 180 --remove-orphans && echo "Vuelve la $(basename "$anterior")." >&2
    limpiar
  fi
  exit 1
}

compose run --rm --no-deps -T entrada caddy validate --config /etc/caddy/Caddyfile < /dev/null >> "$fallo" 2>&1 ||
  volver 'la configuración de la entrada no es válida'

# Las migraciones no se deshacen: antes de tocar nada, una copia aparte.
if [ -d "$anterior" ]; then "$anterior/copia.sh" antes-de-publicar; fi

# Van en un paso propio, con la versión anterior en marcha, para que una larga no se corte a medias.
compose up -d --wait --wait-timeout 180 db || volver 'la base de datos no arranca'
compose run --rm --no-deps -T servicio node node_modules/@landu/db/dist/cjs/migrate.js < /dev/null >> "$fallo" 2>&1 ||
  volver 'la base de datos no se ha podido actualizar'

# La primera vez baja todas las firmas de virus.
if grep -q '^ANTIVIRUS_URL=' "$CARPETA/ajustes"; then
  compose up -d --wait --wait-timeout 600 antivirus || volver 'el antivirus no arranca'
fi
compose up -d --wait --wait-timeout 180 --remove-orphans || volver 'no arranca'
compose exec -T entrada wget -qO /dev/null http://web:3100/ < /dev/null || volver 'la web no responde'
compose exec -T entrada wget -qO /dev/null http://servicio:4000/health < /dev/null || volver 'el servicio no responde'

ln -sfn "$CARPETA" actual
"$CARPETA/copia.sh"
"$CARPETA/vigilar.sh"
limpiar
