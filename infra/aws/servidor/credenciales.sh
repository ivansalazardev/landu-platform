#!/bin/bash
# Cada 15 minutos pide a AWS credenciales de una hora que solo sirven para los archivos de los clientes, y se las deja al
# servicio. Así ningún contenedor tiene los permisos de la máquina y no hay ninguna clave que no caduque.
export CON_CERROJO=1
. "$(dirname "$0")/comun.sh"

# El servicio corre con el usuario 1000 de su imagen.
install -d -m 500 -o 1000 -g 1000 credenciales
printf '[default]\ncredential_process = cat /credenciales/s3.json\n' > credenciales/config
chown 1000:1000 credenciales/config
[ -s rol-archivos ] || exit 0

aws sts assume-role --role-arn "$(cat rol-archivos)" --role-session-name servicio --duration-seconds 3600 |
  jq -e '{Version: 1} + .Credentials' > credenciales/s3.nuevo
chown 1000:1000 credenciales/s3.nuevo
mv credenciales/s3.nuevo credenciales/s3.json
