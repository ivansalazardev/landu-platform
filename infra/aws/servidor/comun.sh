# shellcheck shell=bash
# Lo que comparten los demás. Los datos viven en /opt/plataforma; cada versión, con su configuración y estos guiones, en
# /opt/plataforma/versiones/VERSION. «actual» apunta a la que está en marcha.
set -euo pipefail
umask 077
CARPETA=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)
AQUI=${PLATAFORMA_DIR:-/opt/plataforma}
cd "$AQUI"
DESTINO=$(cat destino-copias)
# El snap no siempre está en el PATH de systemd.
export PATH="$PATH:/snap/bin" AWS_REGION=eu-south-2

# Copiar, restaurar y publicar, de uno en uno.
if [ -z "${CON_CERROJO:-}" ]; then
  exec 9> cerrojo
  flock -w 900 9 || { echo 'Hay otra tarea en marcha desde hace 15 minutos.' >&2; exit 1; }
  export CON_CERROJO=1
fi

compose() { docker compose --project-directory "$AQUI" -f "$CARPETA/compose.yml" --env-file "$CARPETA/.env" "$@"; }
# Las tareas que no leen la entrada la cierran: si no, se comen la de quien las llama.
sql() { compose exec -T db psql -qU landu -d postgres -v ON_ERROR_STOP=1 "$@" < /dev/null; }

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
