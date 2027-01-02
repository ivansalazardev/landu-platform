# AWS como código

Cada plataforma, en una máquina propia de Amazon EC2 en España, con Docker: entrada con https, web, servicio y base de
datos. Las copias y los archivos de los clientes van a S3. Es el montaje barato para empezar: unos 22 USD al mes, sin
impuestos.

- `acceso.yml`: deja entrar a este repositorio en la cuenta, sin claves permanentes, y pone un tope a los permisos. Se
  sube una vez.
- `*.tf` y `plataforma/`: la máquina, su IP, los dos cubos, los permisos, el aviso de caída y el de gasto.
- `servidor/`: lo que corre dentro. `enviar.sh` lo lleva hasta allí.
- `.github/workflows/aws.yml`: cambia la infraestructura, siempre a mano y con aprobación.
- `.github/workflows/publicar.yml`: publica la web sola cuando `main` pasa las pruebas.

## A qué se renuncia

- **Si la máquina falla, todo se para** hasta que se restaura. Llega un correo en unos diez minutos.
- **Se puede perder hasta una hora de datos**, lo que pase desde la última copia. Los archivos de los clientes, no.
- **Al publicar hay un corte** de unos segundos, y otro de madrugada cuando un arreglo del sistema pide reiniciar.

## Primera vez

1. La cuenta de AWS, con la región de España activada (`eu-south-2`), y tres entornos de GitHub, los tres solo para
   `main`: `aws-infraestructura`, con aprobación obligatoria; `aws-lectura`, y `aws`, que es el que publica. **Antes que
   el paso siguiente:** sin la aprobación y sin el límite a `main`, quien pueda subir una rama podría cambiar la cuenta.
2. Subir `acceso.yml` en CloudFormation, en la región de España.
3. En GitHub, en los ajustes del repositorio:

   | Dónde                   | Nombre           | Qué es                                                           |
   | ----------------------- | ---------------- | ---------------------------------------------------------------- |
   | Secreto del repositorio | `AWS_CUENTA`     | El número de la cuenta                                           |
   | Secreto del repositorio | `CORREO_ALERTAS` | Quién recibe los avisos de caída y de gasto                      |
   | Secreto de `aws`        | `PANEL_CLAVE`    | Clave del panel, de 16 caracteres o más                          |
   | Secreto de `aws`        | `SMTP_URL`       | `smtps://usuario:clave@servidor:465`. Sin él no salen correos    |
   | Secreto de `aws`        | `AVISOS_PARA`    | Quién recibe los retos nuevos. Va junto al anterior              |
   | Secretos de `aws`       | `TITULAR_…`      | `NOMBRE`, `NIF`, `DOMICILIO` y `TELEFONO`, sin comilla recta (') |
   | Secreto de `aws`        | `WHATSAPP`       | Número del botón de WhatsApp. Sin él, el botón no sale           |
   | Variable                | `AVISOS_DE`      | Remitente, en un buzón que se lea: a él llegan las respuestas    |
   | Variable                | `DOMINIO`        | `ejemplo.es`. El servicio va en `api.ejemplo.es`                 |
   | Variable                | `WEB_PUBLICADA`  | `true` para abrirla a buscadores. Hasta entonces lleva `noindex` |
   | Variable                | `TAMANO`         | `t4g.small` si no se pone. Ver «Crecer»                          |
   | Variable                | `ARCHIVOS`       | `true` para admitir adjuntos. Ver «Archivos de los clientes»     |
   | Variable                | `DOMINIO_CORREO` | Desde el que se envía con Amazon SES. Ver «Correos»              |
   | Variable                | `CORREO_SES`     | `true` para enviar con Amazon SES. Ver «Correos»                 |

4. En GitHub, **Actions → Infraestructura de AWS**. Enseña qué va a crear y espera la aprobación. Desde aquí cuesta dinero.
   Confirmar el correo de alertas que manda AWS. El aviso de caída suena hasta que se publica por primera vez.
5. Donde se compró el dominio, añadir tres registros `A` con la IP que sale al final: el dominio, `www` y `api`. No se
   cambia nada más: el correo sigue igual y el dominio no se mueve.
6. **Actions → Publicar.** Los certificados https se piden solos cuando el dominio ya apunta a la máquina.

## Publicar y volver atrás

Cada cambio que llega a `main` se publica solo, si las pruebas pasan. Nadie lo aprueba: **quien puede llevar algo a `main`
puede cambiar la web y llegar a sus datos**. Por eso `main` tiene que estar protegida en GitHub: solo con PR, con «CI
correcta» en verde y sin excepciones para administradores. No se aprueba un cambio de infraestructura mientras hay una
publicación en marcha: podría parar la máquina a medias. Para repetir una publicación, o si cambia una clave o una variable,
**Actions → Publicar**. Para deshacer un cambio, se revierte en `main`. Abrir la web a buscadores sigue siendo un paso
aparte: la variable `WEB_PUBLICADA`.

Antes guarda una copia de la base de datos. Si la versión nueva
no funciona, vuelve sola la anterior, con su configuración y sus ajustes. Las migraciones no se deshacen: por eso los
cambios que rompen van en dos pasos.

## Copias

- **Cada hora**, la base de datos va a un cubo aparte: las 24 últimas horas y los 31 últimos días. Las de
  cada día no pasan de unos 40 días, contando los 7 en que lo borrado se puede recuperar.
- **Cada noche**, AWS copia el disco entero y guarda las siete últimas. No se borran con la máquina.
- **Lo que se borra o se sustituye en los cubos** se puede recuperar: 7 días las copias y 30 los archivos de los
  clientes. La máquina no puede borrarlo antes. Desde GitHub se podría acortar el plazo, con aprobación.

Para restaurar, se entra en la máquina desde la consola de EC2 (**Connect → Session Manager**), sin claves ni puertos
abiertos:

```bash
date -u                                             # las copias van en hora UTC: una o dos menos que en España
sudo /opt/plataforma/actual/restaurar.sh horas/15   # o dias/03, o aparte/antes-de-publicar-FECHA
```

Enseña la fecha de la copia y pide confirmación. Si la copia no entra entera, no cambia nada. Lo que había queda en
`aparte/antes-de-restaurar-FECHA`, por si hay que deshacerlo.

Si la máquina se ha perdido: se termina a mano en la consola, se lanza «infraestructura», que crea otra con la misma IP,
se publica y se restaura la última hora. El disco antiguo se queda guardado, y cuesta, hasta que se borra a mano. **Una
copia que no se ha probado no cuenta:** hay que ensayarlo en AWS antes de tener clientes.

## Cuando avisa

El aviso salta si la máquina o el servicio no responden, si la web o el certificado fallan, si pasan tres horas sin
copia, si no se renuevan las credenciales de AWS o si el disco pasa del 85 %. En la máquina:
`sudo journalctl -u plataforma-vigilar -u plataforma-copia -n 50` y `sudo docker logs --tail 100 plataforma-servicio-1` (o
`-web-1`, `-entrada-1`, `-db-1`). Si falló una publicación, sus registros están en `/opt/plataforma/ultimo-fallo.log`.

## Crecer

En GitHub, la variable `TAMANO` (`t4g.medium`, 4 GB; `t4g.large`, 8 GB) y **Actions → Infraestructura de AWS**. Es la misma
máquina con sus datos: se para, cambia y arranca en unos minutos. Si algún día hace falta que no se pare nunca, el montaje
con balanceador y base de datos gestionada está escrito en el historial, en `bcf9f10`.

## Archivos de los clientes

Vienen apagados. Para encenderlos: `TAMANO` en `t4g.medium` como mínimo, aplicar, la variable `ARCHIVOS` en `true` y
publicar. Arranca también el antivirus, sin el que el servicio no guarda nada.

El servicio entra en su cubo con credenciales de una hora que `credenciales.sh` renueva cada 15 minutos. Solo puede poner,
leer y quitar archivos. Un archivo quitado se puede recuperar durante 30 días y después desaparece: la política de
privacidad tiene que decirlo.

El asistente y los audios no entran todavía en este montaje.

## Correos

Salen por `SMTP_URL`. Para que salgan por Amazon SES en España, sin ninguna clave guardada:

1. Volver a subir `acceso.yml` en CloudFormation, si la cuenta se creó antes de que incluyera SES.
2. La variable `DOMINIO_CORREO` (`ejemplo.es`) y **Actions → Infraestructura de AWS**. Al final enseña seis registros.
3. Añadirlos donde se compró el dominio. Son nuevos: **no se cambia ni se quita ninguno**. El MX y el SPF del dominio son los
   del buzón y siguen igual. Si ya hay un `_dmarc`, ese registro sobra.
4. En la consola de SES, región de España: esperar a que el dominio salga verificado y pedir la salida del modo de pruebas
   (**Request production access**, tipo transaccional). Hasta que AWS lo acepta, solo se puede escribir a direcciones
   verificadas.
5. Con las dos cosas, la variable `CORREO_SES` en `true` y **Actions → Publicar**. Para volver a `SMTP_URL`, se quita y se
   publica.

Después, entrar en la zona con un correo propio: si el enlace no llega, se quita la variable y se mira el registro del
servicio, que dice el motivo.

Lo que rebota llega como un correo al buzón del remitente, y SES no vuelve a escribir a esa dirección, **tampoco para
mandarle el enlace para entrar**. Si alguien dice que no le llega nada, se quita su dirección en la consola de SES,
**Suppression list**.

## Otra plataforma

Otra entrada en `TF_VAR_plataformas` le da su máquina, su IP, sus cubos y su aviso. Lo que corre dentro lo publica su
propio repositorio.

## Comprobar sin cuenta de AWS

```bash
terraform init -backend=false && terraform validate -no-tests && terraform test
sudo infra/aws/tests/servidor.sh   # desde la raíz, con las imágenes construidas con la etiqueta v1
```
