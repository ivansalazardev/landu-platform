#!/bin/bash
# Cada 5 minutos. Si algo va mal, quita la señal: la entrada responde 503 y AWS manda el correo.
. "$(dirname "$0")/comun.sh"

mal=''
[ -n "$(find estado -name ultima-copia -mmin -180)" ] || mal="$mal Más de tres horas sin copia."
[ "$(df --output=pcent "$AQUI" | tail -1 | tr -dc 0-9)" -lt 85 ] || mal="$mal Disco por encima del 85 %."

if [ -z "$mal" ]; then
  install -m 644 /dev/null estado/bien
else
  rm -f estado/bien
  echo "Aviso:$mal" >&2
fi
