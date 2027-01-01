#!/bin/bash
# enviar.sh VERSION. Lo usa GitHub al publicar: lleva las imágenes y los guiones a la máquina y la pone al día.
# Entra con unas claves que AWS crea para cada vez y caducan solas, y solo abre la puerta mientras dura.
set -euo pipefail
umask 077

version=$1
maquina=${MAQUINA:?}
aqui=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
export AWS_REGION=eu-south-2 AWS_PAGER=''

# Cada ajuste en su línea y entre comillas simples, para que un signo raro en una clave no cambie nada.
for nombre in DOMINIO DOMINIO_API PANEL_CLAVE SMTP_URL AVISOS_DE AVISOS_PARA; do
  valor=${!nombre:-}
  case $valor in *[\'\\]* | *$'\n'*) echo "$nombre no puede llevar comillas simples, barras invertidas ni saltos de línea." >&2; exit 1 ;; esac
  printf "%s='%s'\n" "$nombre" "$valor"
done > "$tmp/ajustes"

mi_ip=$(curl -fsS https://checkip.amazonaws.com)
# Deja abierto exactamente esto y nada más. Sin argumento, lo mismo que plataforma/main.tf.
puertos() {
  jq -nc --arg ip "${1:-}" '[
    (80, 443 | {fromPort: ., toPort: ., protocol: "tcp", cidrs: ["0.0.0.0/0"], ipv6Cidrs: ["::/0"]}),
    ({fromPort: 22, toPort: 22, protocol: "tcp", cidrListAliases: ["lightsail-connect"]}
      + if $ip == "" then {} else {cidrs: [$ip + "/32"]} end)
  ]' > "$tmp/puertos.json"
  aws lightsail put-instance-public-ports --instance-name "$maquina" --port-infos "file://$tmp/puertos.json" > /dev/null
}
cerrar() {
  codigo=$?
  puertos || { echo 'AVISO: no se ha podido cerrar el puerto 22. Aplicar la infraestructura lo cierra.' >&2; codigo=1; }
  rm -rf "$tmp"
  exit "$codigo"
}
trap cerrar EXIT
puertos "$mi_ip"
# Que ningún contenedor pueda pedir los permisos de la máquina sobre las copias.
aws lightsail update-instance-metadata-options --instance-name "$maquina" --http-tokens required \
  --http-put-response-hop-limit 1 > /dev/null

aws lightsail get-instance-access-details --instance-name "$maquina" --protocol ssh > "$tmp/acceso.json"
dato() { jq -er ".accessDetails.$1" "$tmp/acceso.json"; }
dato privateKey > "$tmp/llave"
dato certKey > "$tmp/llave-cert.pub"
ip=$(dato ipAddress)
usuario=$(dato username)
# La máquina tiene que ser la que dice AWS: si no coincide, no se entra.
jq -er --arg ip "$ip" '.accessDetails.hostKeys[] | "\($ip) \(.algorithm) \(.publicKey)"' "$tmp/acceso.json" > "$tmp/conocidas"
opciones=(-i "$tmp/llave" -o IdentitiesOnly=yes -o UserKnownHostsFile="$tmp/conocidas" -o StrictHostKeyChecking=yes
  -o ServerAliveInterval=15 -o ConnectTimeout=20)
en_maquina() { ssh "${opciones[@]}" "$usuario@$ip" "$@"; }

# La primera vez puede estar todavía instalándose.
for _ in $(seq 30); do
  en_maquina sudo test -f /opt/plataforma/lista 2> /dev/null && break
  sleep 10
done
en_maquina sudo test -f /opt/plataforma/lista

docker save "landu-web:$version" "landu-servicio:$version" | gzip -1 | en_maquina 'gunzip | sudo docker load'
carpeta=/opt/plataforma/versiones/$version
en_maquina "sudo install -d -m 700 '$carpeta'"
tar -C "$aqui/servidor" -cz . | en_maquina "sudo tar -C '$carpeta' -xz --no-same-owner"
en_maquina "sudo install -m 600 /dev/stdin '$carpeta/ajustes'" < "$tmp/ajustes"
en_maquina "sudo '$carpeta/publicar.sh' && sudo '$carpeta/instalar.sh'"
