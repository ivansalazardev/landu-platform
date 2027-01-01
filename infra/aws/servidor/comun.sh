# shellcheck shell=bash
# Lo que comparten los demás.
set -euo pipefail
umask 077
AQUI=${PLATAFORMA_DIR:-/opt/plataforma}
cd "$AQUI"
DESTINO=$(cat destino-copias)
# El snap no siempre está en el PATH de systemd.
export PATH="$PATH:/snap/bin"

compose() { docker compose --env-file .env "$@"; }

# Una copia que no se puede leer no vale.
legible() { compose exec -T db pg_restore -l < "$1" | grep -c 'TABLE DATA' > /dev/null; }

# Fuera de las pruebas, el destino siempre es un cubo.
subir() {
  case $DESTINO in
    s3://*) aws s3 cp --only-show-errors "$1" "$DESTINO/$2" ;;
    *) mkdir -p "$(dirname "$DESTINO/$2")" && cp "$1" "$DESTINO/$2" ;;
  esac
}

bajar() {
  case $DESTINO in
    s3://*) aws s3 cp --only-show-errors "$DESTINO/$1" "$2" ;;
    *) cp "$DESTINO/$1" "$2" ;;
  esac
}
