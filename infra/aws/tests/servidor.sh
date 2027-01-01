#!/bin/bash
# Levanta el montaje entero en este ordenador y comprueba lo que no puede fallar: publicar, volver atrás, copiar y
# restaurar. Necesita Docker, los puertos 80 y 443 libres, y las imágenes landu-web:v1 y landu-servicio:v1.
set -euo pipefail
aqui=$(cd "$(dirname "$0")/.." && pwd)
PLATAFORMA_DIR=$(mktemp -d)
export PLATAFORMA_DIR
cp -R "$aqui/servidor/." "$PLATAFORMA_DIR"
cd "$PLATAFORMA_DIR"
echo "$PLATAFORMA_DIR/cubo" > destino-copias
cat > ajustes <<'FIN'
DOMINIO='ejemplo.localhost'
DOMINIO_API='api.ejemplo.localhost'
PANEL_CLAVE='clave-de-prueba-$con-"signos"'
LICITACIONES_CARGA='false'
FIN
dc() { docker compose --env-file "$PLATAFORMA_DIR/.env" -f "$PLATAFORMA_DIR/compose.yml" "$@"; }
terminar() {
  codigo=$?
  [ $codigo = 0 ] || dc logs --tail 40 || true
  dc down -v --remove-orphans > /dev/null 2>&1 || true
  docker rmi landu-web:rota landu-servicio:rota > /dev/null 2>&1 || true
  rm -rf "$PLATAFORMA_DIR"
  exit $codigo
}
trap terminar EXIT
bien() { echo "✓ $1"; }
mal() { echo "✗ $1" >&2; exit 1; }
sql() { dc exec -T db psql -U landu landu -Atc "$1"; }
pide() { curl -sS --noproxy '*' -k --resolve "$1:443:127.0.0.1" --resolve "$1:80:127.0.0.1" -o /dev/null -w '%{http_code}' "$2"; }
espera() { # espera CÓDIGO HOST URL
  for _ in $(seq 20); do [ "$(pide "$2" "$3")" = "$1" ] && return 0; sleep 1; done
  return 1
}

./publicar.sh v1
espera 200 ejemplo.localhost https://ejemplo.localhost/ || mal 'La web no responde'
espera 200 api.ejemplo.localhost https://api.ejemplo.localhost/health || mal 'El servicio no responde'
espera 301 www.ejemplo.localhost https://www.ejemplo.localhost/ || mal 'www no lleva a la web'
bien 'Publica la web y el servicio con https'

[ "$(docker inspect "$(dc ps -q servicio)" -f '{{range .Config.Env}}{{println .}}{{end}}' | grep ^PANEL_CLAVE=)" = \
  'PANEL_CLAVE=clave-de-prueba-$con-"signos"' ] || mal 'La clave llega cambiada'
bien 'Las claves con signos raros llegan enteras'

abiertos=$(docker ps --filter label=com.docker.compose.project=plataforma --format '{{.Names}} {{.Ports}}' | grep -c '0\.0\.0\.0')
[ "$abiertos" = 1 ] || mal 'Hay más de un contenedor abierto a internet'
bien 'Solo la entrada está abierta a internet'

espera 200 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'La vigilancia no da el visto bueno'
touch -d '4 hours ago' estado/ultima-copia && ./vigilar.sh 2> /dev/null
espera 503 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'No avisa si faltan copias'
./copia.sh && ./vigilar.sh
espera 200 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'El aviso no se quita'
bien 'Avisa si lleva horas sin copia, y deja de avisar al arreglarse'

sql "CREATE TABLE prueba (n int); INSERT INTO prueba SELECT generate_series(1, 1000)" > /dev/null
./copia.sh
sql 'DELETE FROM prueba WHERE n > 10' > /dev/null
./restaurar.sh "horas/$(date -u +%H)"
[ "$(sql 'SELECT count(*) FROM prueba')" = 1000 ] || mal 'La copia no devuelve los datos'
espera 200 api.ejemplo.localhost https://api.ejemplo.localhost/health || mal 'No arranca después de restaurar'
./restaurar.sh antes-de-restaurar
[ "$(sql 'SELECT count(*) FROM prueba')" = 10 ] || mal 'No se puede deshacer una restauración'
bien 'Restaura una copia, y se puede deshacer'

printf 'FROM landu-servicio:v1\nCMD ["false"]\n' | docker build -q -t landu-servicio:rota - > /dev/null
docker tag landu-web:v1 landu-web:rota
if ./publicar.sh rota 2> /dev/null; then mal 'Da por buena una versión rota'; fi
[ "$(cat version)" = v1 ] || mal 'Apunta la versión rota'
espera 200 api.ejemplo.localhost https://api.ejemplo.localhost/health || mal 'No vuelve la versión anterior'
[ "$(sql 'SELECT count(*) FROM prueba')" = 10 ] || mal 'Se pierden datos al volver atrás'
bien 'Si una versión no arranca, vuelve la anterior con sus datos'
