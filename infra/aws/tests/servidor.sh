#!/bin/bash
# Levanta el montaje entero en este ordenador y comprueba lo que no puede fallar: publicar, volver atrás, copiar y
# restaurar. Necesita Docker y las imágenes landu-web:v1 y landu-servicio:v1.
set -euo pipefail
aqui=$(cd "$(dirname "$0")/.." && pwd)
PLATAFORMA_DIR=$(mktemp -d)
export PLATAFORMA_DIR
cd "$PLATAFORMA_DIR"
# El certificado de prueba dura horas.
export MARGEN_CERTIFICADO=60
# Las máquinas de GitHub a veces tienen ocupado el 443. Aquí se usan dos puertos libres; lo demás es igual que en la real.
libre() { # libre DESDE
  for p in $(seq "$1" $(($1 + 99))); do [ -n "$(ss -Htan "sport = :$p")" ] || { echo "$p"; return; }; done
  return 1
}
http=$(libre 18080)
https=$(libre 18443)
# Deja una versión en su carpeta, como hace enviar.sh.
preparar() {
  mkdir -p "versiones/$1" && cp -R "$aqui/servidor/." "versiones/$1" && cp ajustes "versiones/$1/ajustes"
  sed -i "s#'80:80', '443:443', '443:443/udp'#'$http:80', '$https:443', '$https:443/udp'#" "versiones/$1/compose.yml"
  sed -i "s#127\.0\.0\.1:443#127.0.0.1:$https#" "versiones/$1/vigilar.sh"
  grep -q "$https:443/udp" "versiones/$1/compose.yml" && grep -q "127.0.0.1:$https" "versiones/$1/vigilar.sh" ||
    mal 'Han cambiado los puertos del montaje: hay que ajustar esta prueba'
}
echo "$PLATAFORMA_DIR/cubo" > destino-copias
cat > ajustes <<'FIN'
DOMINIO='ejemplo.localhost'
DOMINIO_API='api.ejemplo.localhost'
PANEL_CLAVE='clave-de-prueba-$con-"signos"'
LICITACIONES_CARGA='false'
FIN
dc() { docker compose --project-directory . --env-file actual/.env -f actual/compose.yml "$@"; }
terminar() {
  codigo=$?
  [ $codigo = 0 ] || dc logs --tail 40 || true
  dc down -v --remove-orphans > /dev/null 2>&1 || true
  docker ps -aq --filter label=com.docker.compose.project=plataforma | xargs -r docker rm -f > /dev/null 2>&1 || true
  docker rmi landu-{web,servicio}:{rota,clave,entrada} > /dev/null 2>&1 || true
  rm -rf "$PLATAFORMA_DIR"
  exit $codigo
}
trap terminar EXIT
bien() { echo "✓ $1"; }
mal() { echo "✗ $1" >&2; exit 1; }
sql() { dc exec -T db psql -U landu landu -Atc "$1" < /dev/null; }
pide() { curl -sS --noproxy '*' -k --connect-to "$1:443:127.0.0.1:$https" --connect-to "$1:80:127.0.0.1:$http" -o /dev/null -w '%{http_code}' "$2"; }
espera() { # espera CÓDIGO HOST URL
  for _ in $(seq 20); do [ "$(pide "$2" "$3")" = "$1" ] && return 0; sleep 1; done
  return 1
}

preparar v1
versiones/v1/publicar.sh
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

# Unas credenciales de mentira en el sitio donde las deja credenciales.sh: el SDK del servicio tiene que encontrarlas.
cat > credenciales/s3.json <<FIN
{"Version": 1, "AccessKeyId": "prueba", "SecretAccessKey": "x", "SessionToken": "y", "Expiration": "$(date -u -d '+1 hour' +%FT%TZ)"}
FIN
chown 1000:1000 credenciales/s3.json
visto=$(dc exec -T servicio node -e "
  const { TranscribeClient } = require('@aws-sdk/client-transcribe');
  new TranscribeClient({ region: 'eu-south-2' }).config.credentials().then((c) => console.log(c.accessKeyId, !!c.expiration));
" < /dev/null)
[ "$visto" = 'prueba true' ] || mal "El servicio no encuentra las credenciales temporales: $visto"
bien 'El servicio usa credenciales temporales, y sabe cuándo caducan'

espera 200 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'La vigilancia no da el visto bueno'
touch -d '4 hours ago' estado/ultima-copia && actual/vigilar.sh 2> /dev/null
espera 503 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'No avisa si faltan copias'
actual/copia.sh && actual/vigilar.sh
espera 200 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'El aviso no se quita'
bien 'Avisa si lleva horas sin copia, y deja de avisar al arreglarse'

dc stop web > /dev/null 2>&1 && actual/vigilar.sh 2> /dev/null
espera 503 api.ejemplo.localhost http://api.ejemplo.localhost/vigilancia || mal 'No avisa si cae la web'
dc start web > /dev/null 2>&1
bien 'Avisa si cae la web'

cuantas() { sql 'SELECT count(*) FROM prueba'; }
sql "CREATE TABLE prueba (n int); INSERT INTO prueba SELECT generate_series(1, 1000)" > /dev/null
actual/copia.sh
sql 'DELETE FROM prueba WHERE n > 10' > /dev/null
hora=horas/$(date -u +%H)

# Una copia a la que le falta el final: se puede listar, pero no entra entera.
mkdir -p cubo/aparte && head -c 60000 "cubo/$hora.dump" > cubo/aparte/cortada.dump
if actual/restaurar.sh aparte/cortada --si > /dev/null 2>&1; then mal 'Da por buena una copia cortada'; fi
[ "$(cuantas)" = 10 ] || mal 'Una copia cortada cambia los datos'
espera 200 api.ejemplo.localhost https://api.ejemplo.localhost/health || mal 'Una copia cortada tira el servicio'
bien 'Una copia que no entra entera no cambia nada'

actual/restaurar.sh "$hora" --si
[ "$(cuantas)" = 1000 ] || mal 'La copia no devuelve los datos'
espera 200 api.ejemplo.localhost https://api.ejemplo.localhost/health || mal 'No arranca después de restaurar'
antes=$(cd cubo && ls aparte/antes-de-restaurar-*.dump | tail -1)
actual/restaurar.sh "${antes%.dump}" --si
[ "$(cuantas)" = 10 ] || mal 'No se puede deshacer una restauración'
bien 'Restaura una copia, y se puede deshacer'

# no_vale VERSIÓN: esa versión tiene que fallar y dejar la anterior funcionando con sus datos.
no_vale() {
  if "versiones/$1/publicar.sh" > /dev/null 2> fallo; then mal "Da por buena la versión $1"; fi
  grep -q 'Vuelve la v1' fallo || { cat fallo; mal "No vuelve la anterior a $1"; }
  [ "$(basename "$(readlink -f actual)")" = v1 ] || mal "Apunta la versión $1"
  espera 200 ejemplo.localhost https://ejemplo.localhost/ || mal "La web no vuelve tras $1"
  espera 200 api.ejemplo.localhost https://api.ejemplo.localhost/health || mal "El servicio no vuelve tras $1"
  [ "$(cuantas)" = 10 ] || mal "Se pierden datos tras $1"
}
printf 'FROM landu-servicio:v1\nCMD ["false"]\n' | docker build -q -t landu-servicio:rota - > /dev/null
docker tag landu-web:v1 landu-web:rota
preparar rota && no_vale rota
bien 'Si una versión no arranca, vuelve la anterior con sus datos'

for v in clave entrada; do docker tag landu-web:v1 "landu-web:$v"; docker tag landu-servicio:v1 "landu-servicio:$v"; done
preparar clave && sed -i "s/^PANEL_CLAVE=.*/PANEL_CLAVE='corta'/" versiones/clave/ajustes && no_vale clave
preparar entrada && echo 'esto no vale {' >> versiones/entrada/Caddyfile && no_vale entrada
bien 'Si falla un ajuste o la entrada, también vuelve'
