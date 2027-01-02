#!/bin/bash
# enviar.sh VERSION. Lo usa GitHub al publicar: deja las imágenes y los guiones en el cubo de la máquina y le da la orden
# de ponerse al día. No hay que abrir ningún puerto ni guardar ninguna clave para entrar.
set -euo pipefail
umask 077

version=$1
maquina=${MAQUINA:?}
cubo=plataformas-$maquina-copias-${CUENTA:?}
aqui=$(cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export AWS_REGION=eu-south-2 AWS_PAGER=''

if [ "${ARCHIVOS:-}" = true ]; then
  export ARCHIVOS_CUBO=plataformas-$maquina-archivos-$CUENTA ARCHIVOS_REGION=$AWS_REGION
  export ANTIVIRUS_URL=tcp://antivirus:3310 COMPOSE_PROFILES=archivos
fi
if [ "${CORREO_SES:-}" = true ]; then
  # El permiso es solo para ese dominio: con otro remitente no saldría ningún correo, tampoco los enlaces para entrar.
  [ -n "${DOMINIO_CORREO:-}" ] && [ "${AVISOS_DE##*@}" = "$DOMINIO_CORREO" ] ||
    { echo 'Con CORREO_SES, AVISOS_DE tiene que ser una dirección de DOMINIO_CORREO.' >&2; exit 1; }
  export SES_REGION=$AWS_REGION
fi
# Cada ajuste en su línea y entre comillas simples, para que un signo raro en una clave no cambie nada.
for nombre in DOMINIO DOMINIO_API PANEL_CLAVE SES_REGION SMTP_URL AVISOS_DE AVISOS_PARA ARCHIVOS_CUBO ARCHIVOS_REGION \
  ANTIVIRUS_URL COMPOSE_PROFILES TITULAR_NOMBRE TITULAR_NIF TITULAR_DOMICILIO TITULAR_TELEFONO; do
  valor=${!nombre:-}
  [ -n "$valor" ] || continue
  case $valor in *[\'\\]* | *$'\n'*) echo "$nombre no puede llevar comillas simples, barras invertidas ni saltos de línea." >&2; exit 1 ;; esac
  printf "%s='%s'\n" "$nombre" "$valor"
done > "$tmp/ajustes"

id=$(aws ec2 describe-instances --query 'Reservations[].Instances[].InstanceId' --output text \
  --filters "Name=tag:Name,Values=$maquina" Name=instance-state-name,Values=running)
[[ $id =~ ^i-[0-9a-f]+$ ]] || { echo "Tiene que haber una máquina en marcha que se llame $maquina, y solo una." >&2; exit 1; }

# Recién creada, tarda un poco en poder recibir órdenes.
conectada=''
for _ in $(seq 60); do
  conectada=$(aws ssm describe-instance-information --filters "Key=InstanceIds,Values=$id" \
    --query 'InstanceInformationList[0].PingStatus' --output text)
  [ "$conectada" = Online ] && break
  sleep 10
done
[ "$conectada" = Online ] || { echo 'La máquina no recibe órdenes de AWS.' >&2; exit 1; }

# Las claves van cifradas y aparte, no en el cubo ni en la orden.
aws ssm put-parameter --name "/plataformas/$maquina/ajustes" --type SecureString --overwrite \
  --value "file://$tmp/ajustes" > /dev/null
docker save "landu-web:$version" "landu-servicio:$version" | gzip -1 > "$tmp/imagenes.tar.gz"
tar -C "$aqui/servidor" -czf "$tmp/guiones.tar.gz" .
for f in imagenes guiones; do
  aws s3 cp --only-show-errors "$tmp/$f.tar.gz" "s3://$cubo/entregas/$version/$f.tar.gz"
done

# Lo que se ejecuta en la máquina. La primera vez puede estar todavía instalándose.
cat > "$tmp/orden" <<FIN
set -eu
# El idioma, para que las tildes y las eñes de los ajustes lleguen bien.
export PATH="\$PATH:/snap/bin" AWS_REGION=$AWS_REGION LC_ALL=C.UTF-8
for _ in \$(seq 60); do [ -f /opt/plataforma/lista ] && break; sleep 10; done
[ -f /opt/plataforma/lista ] || { echo 'La máquina no ha terminado de instalarse.'; exit 1; }
v=/opt/plataforma/versiones/$version
umask 077
mkdir -p "\$v"
aws s3 cp --only-show-errors s3://$cubo/entregas/$version/guiones.tar.gz - | tar -C "\$v" -xz --no-same-owner
aws s3 cp --only-show-errors s3://$cubo/entregas/$version/imagenes.tar.gz - | gunzip | docker load > /dev/null
# Con «cat» en medio: Ubuntu no deja que «aws» escriba en un fichero que no ha abierto él, y quedaría vacío sin avisar.
aws ssm get-parameter --name /plataformas/$maquina/ajustes --with-decryption --query Parameter.Value --output text | cat > "\$v/ajustes"
grep -q '^DOMINIO=' "\$v/ajustes" || { echo 'No han llegado los ajustes.'; exit 1; }
"\$v/publicar.sh"
"\$v/instalar.sh"
FIN
jq -n --rawfile orden "$tmp/orden" '{commands: [$orden], executionTimeout: ["1800"]}' > "$tmp/parametros.json"
orden=$(aws ssm send-command --instance-ids "$id" --document-name AWS-RunShellScript \
  --parameters "file://$tmp/parametros.json" --timeout-seconds 600 --query Command.CommandId --output text)

estado=Pending
for _ in $(seq 240); do
  sleep 10
  estado=$(aws ssm get-command-invocation --command-id "$orden" --instance-id "$id" --query Status --output text 2> /dev/null || echo Pending)
  case $estado in Pending | InProgress | Delayed) ;; *) break ;; esac
done
# Los guiones solo escriben el resultado, nunca los registros del servicio: esto se ve en público.
aws ssm get-command-invocation --command-id "$orden" --instance-id "$id" \
  --query '[StandardOutputContent, StandardErrorContent]' --output text | grep -v '^ *Container \|^ *Network ' || true
[ "$estado" = Success ] || { echo "No se ha publicado: $estado." >&2; exit 1; }
