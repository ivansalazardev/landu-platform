#!/bin/bash
# Comprueba lo que enviar.sh manda a la máquina, con un AWS de mentira. No necesita cuenta ni Docker.
set -euo pipefail
aqui=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
export FALSO=$tmp/falso
mkdir -p "$tmp/bin" "$FALSO" "$tmp/plataforma"
touch "$tmp/plataforma/lista"

# Como en Ubuntu: la orden «aws» es un snap y el sistema no le deja escribir en un fichero que abre otro. No da error.
cat > "$tmp/bin/aws" <<'AWS'
#!/bin/bash
[ -f /dev/stdout ] && exec > /dev/null
valor() { while [ $# -gt 0 ]; do [ "$1" = "$opcion" ] && { echo "$2"; return; }; shift; done; }
case "$1 $2" in
  'ec2 describe-instances') echo i-0123456789abcdef0 ;;
  'ssm describe-instance-information') echo Online ;;
  'ssm put-parameter') opcion=--value; f=$(valor "$@"); cp "${f#file://}" "$FALSO/ajustes" ;;
  'ssm get-parameter') [ -n "${SIN_AJUSTES:-}" ] || { cat "$FALSO/ajustes"; echo; } ;;
  'ssm send-command') opcion=--parameters; f=$(valor "$@"); cp "${f#file://}" "$FALSO/orden.json"; echo orden ;;
  'ssm get-command-invocation') echo Success ;;
  's3 cp')
    if [ "$5" = - ]; then cat "$FALSO/$(basename "$4")"; else cp "$4" "$FALSO/$(basename "$5")"; fi ;;
  *) echo "No se esperaba: aws $*" >&2; exit 1 ;;
esac
AWS
printf '#!/bin/bash\n[ "$1" = save ] && echo imagenes || cat > /dev/null\n' > "$tmp/bin/docker"
chmod +x "$tmp/bin/"*
export PATH="$tmp/bin:$PATH"

MAQUINA=prueba CUENTA=000000000000 DOMINIO=ejemplo.test DOMINIO_API=api.ejemplo.test \
  PANEL_CLAVE='con-$igno "raro"' CORREO_SES=true \
  DOMINIO_CORREO=ejemplo.test AVISOS_DE=landu@ejemplo.test TITULAR_DOMICILIO='Calle Inventada, 1, 2.º B' "$aqui/enviar.sh" v1 > /dev/null

# La orden, tal cual, en una carpeta de prueba y sin llegar a publicar.
jq -r '.commands[0]' "$FALSO/orden.json" | sed "s#/opt/plataforma#$tmp/plataforma#g" |
  grep -v '^"\$v/\(publicar\|instalar\)\.sh"$' > "$tmp/orden"
v=$tmp/plataforma/versiones/v1

sh "$tmp/orden"
for linea in "DOMINIO='ejemplo.test'" "DOMINIO_API='api.ejemplo.test'" "PANEL_CLAVE='con-\$igno \"raro\"'" \
  "SES_REGION='eu-south-2'" "TITULAR_DOMICILIO='Calle Inventada, 1, 2.º B'"; do
  grep -qxF "$linea" "$v/ajustes" || { echo "✗ A la máquina no le llega: ${linea%%=*}" >&2; exit 1; }
done
[ -x "$v/publicar.sh" ] || { echo '✗ A la máquina no le llegan los guiones' >&2; exit 1; }
echo '✓ A la máquina le llegan los guiones y los ajustes'

if SIN_AJUSTES=1 sh "$tmp/orden" > /dev/null; then echo '✗ Publica sin ajustes' >&2; exit 1; fi
echo '✓ Si los ajustes no llegan, se para'

export MAQUINA=prueba CUENTA=000000000000 DOMINIO=ejemplo.test
"$aqui/enviar.sh" v2 > /dev/null
if grep -q SES_REGION "$FALSO/ajustes"; then echo '✗ Usa Amazon SES sin pedirlo' >&2; exit 1; fi
if CORREO_SES=true DOMINIO_CORREO=ejemplo.test AVISOS_DE=landu@otro.test "$aqui/enviar.sh" v3 > /dev/null 2>&1; then
  echo '✗ Publica con un remitente de otro dominio' >&2; exit 1
fi
echo '✓ Amazon SES, solo si se pide y con un remitente de su dominio'
