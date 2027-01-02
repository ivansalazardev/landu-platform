#!/bin/bash
# Cada 5 minutos. Si algo va mal, quita la señal: la entrada responde 503 y AWS manda el correo. Que la máquina o el
# servicio no respondan lo ve AWS desde fuera.
export CON_CERROJO=1
. "$(dirname "$0")/comun.sh"

dominio=$(sed -n "s/^DOMINIO='\(.*\)'$/\1/p" "$CARPETA/ajustes")
mal=''
[ -n "$(find estado -name ultima-copia -mmin -180)" ] || mal="$mal Más de tres horas sin copia."
[ "$(df --output=pcent "$AQUI" | tail -1 | tr -dc 0-9)" -lt 85 ] || mal="$mal Disco por encima del 85 %."
compose exec -T entrada wget -qT 20 -O /dev/null http://web:3100/ < /dev/null || mal="$mal La web no responde."
if grep -Eq '^(ARCHIVOS_CUBO|SES_REGION)=' "$CARPETA/ajustes"; then
  [ -n "$(find credenciales -name s3.json -mmin -50)" ] || mal="$mal Las credenciales de AWS no se renuevan."
fi
# Se renuevan un mes antes: si queda menos de una semana, algo falla.
echo | timeout 20 openssl s_client -connect 127.0.0.1:443 -servername "$dominio" 2> /dev/null |
  openssl x509 -noout -checkend "${MARGEN_CERTIFICADO:-604800}" > /dev/null 2>&1 || mal="$mal El certificado falta o caduca pronto."

if [ -z "$mal" ]; then
  install -m 644 /dev/null estado/bien
else
  rm -f estado/bien
  echo "Aviso:$mal" >&2
fi
