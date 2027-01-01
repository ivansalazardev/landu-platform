#!/bin/bash
# publicar.sh VERSION. Las imágenes ya están en la máquina. Si la versión nueva no responde, vuelve la anterior.
. "$(dirname "$0")/comun.sh"

nueva=$1
anterior=$(cat version 2>/dev/null || true)
mkdir -p datos/db datos/certificados estado
chmod 755 estado

# Se crea aquí y no sale de la máquina.
[ -s clave-db ] || openssl rand -hex 32 > clave-db

# Encadenado con «&&» a propósito: dentro de un «if», bash no se para solo cuando algo falla.
poner() {
  { cat ajustes && echo "CLAVE_DB=$(cat clave-db)" && echo "VERSION=$1"; } > .env &&
    compose up -d --wait --wait-timeout 180 --remove-orphans &&
    # La configuración de la entrada va en un fichero: un cambio ahí no la reinicia sola.
    compose restart entrada
}

# Las migraciones no se deshacen: antes de tocar nada, una copia con su nombre.
[ -z "$anterior" ] || ./copia.sh "antes-de-publicar"

if ! poner "$nueva"; then
  compose logs --tail 50 servicio web >&2 || true
  if [ -n "$anterior" ]; then
    echo "La versión $nueva no arranca. Vuelve la $anterior." >&2
    poner "$anterior"
  fi
  exit 1
fi
echo "$nueva" > version

./copia.sh
./vigilar.sh

# Se guardan las tres últimas versiones, por si hay que volver.
for i in landu-web landu-servicio; do
  docker images "$i" --format '{{.CreatedAt}}|{{.Repository}}:{{.Tag}}' | sort -r | cut -d'|' -f2 | tail -n +4 |
    grep -v ":$nueva$" | xargs -r docker rmi || true
done
