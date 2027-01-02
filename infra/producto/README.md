# Poner en marcha el producto

La web (`apps/site`), el servicio (`apps/api`, arranque `main-retos`) y una base de datos PostgreSQL 16. Lo que hay
en `infra/` fuera de esta carpeta es de la demo y no se usa.

## En tu ordenador

Con Docker instalado, un solo comando levanta la web, el servicio, la base de datos y un buzón de prueba, con las
mismas imágenes que se despliegan:

```bash
docker compose -f infra/producto/compose.yml up --build
```

Web en <http://localhost:3100>, panel en <http://localhost:3100/panel> (clave `clave-solo-en-local`) y los correos en
<http://localhost:8025>. Nada sale de tu ordenador. En Safari no se puede entrar en la zona sin `https`: usa Chrome o
Firefox. Para empezar de cero, `docker compose -f infra/producto/compose.yml down -v`.

## Qué hace falta

- Un dominio con la web y el servicio debajo: por ejemplo `ejemplo.es` y `api.ejemplo.es`. Con dominios distintos el
  navegador no guarda la sesión y nadie puede entrar en la zona.
- PostgreSQL 16 con las extensiones `pgcrypto` y `vector`, en la Unión Europea y con copias diarias.
- Una cuenta de correo de envío (SMTP) con el dominio verificado (SPF, DKIM y DMARC). Sin ella todo funciona, pero no
  salen avisos y los enlaces de acceso se copian a mano desde el panel.
- Un cubo de Amazon S3 para los archivos de los clientes, o de otro servicio compatible. Ver «Archivos». Si hay un proxy
  delante, tiene que admitir envíos de 75 MB y esperar cinco minutos una respuesta.
- Un antivirus que revise esos archivos: el contenedor `clamav/clamav-debian:1.5`, con 3 GB de memoria. Ver «Antivirus».

## Variables

| Servicio                | Qué es                                                                                                                                                                                                     |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`          | Conexión a la base de datos. En AWS RDS, con `?sslmode=verify-full&sslrootcert=/app/rds.pem`: la imagen trae sus certificados                                                                              |
| `CORS_ORIGIN`           | Dirección de la web, `https://ejemplo.es`                                                                                                                                                                  |
| `WEB_URL`               | La misma, para los enlaces de los correos. Solo hace falta si `CORS_ORIGIN` lleva varias                                                                                                                   |
| `PANEL_CLAVE`           | Clave del panel, de 16 caracteres o más. Sin ella, el panel está cerrado                                                                                                                                   |
| `IP_HEADER`             | Cabecera donde el alojamiento pone la IP de quien entra. Si trae varias, vale la última. Sin ella, el límite de intentos cuenta a todos como uno solo                                                      |
| `SMTP_URL`              | `smtps://usuario:clave@servidor:465`                                                                                                                                                                       |
| `AVISOS_DE`             | Remitente de los correos                                                                                                                                                                                   |
| `AVISOS_PARA`           | Quién recibe en Landu los retos y solicitudes nuevos                                                                                                                                                       |
| `LICITACIONES_CARGA`    | Con `true`, lee cada día las licitaciones de la fuente oficial. Necesita salida a `contrataciondelsectorpublico.gob.es`                                                                                    |
| `REGISTRO_ABIERTO`      | Con `true`, cualquiera puede crear su cuenta en `/registro`. Necesita el correo. Sin ella, está cerrado                                                                                                    |
| `ANTHROPIC_API_KEY`     | Clave de Anthropic para el asistente de la zona. Tiene coste por uso. Sin ella, el asistente no aparece y lo demás funciona igual                                                                          |
| `ASISTENTE_TOPE_DIARIO` | Preguntas al asistente por empresa y día. 60 si no se pone                                                                                                                                                 |
| `VOZ_REGION`            | `eu-central-1` (Fráncfort) o `eu-west-1` (Irlanda). Permite contar un reto con un audio, con Amazon Transcribe. Tiene coste por minuto. Necesita también el asistente. Sin ella, no aparece                |
| `SERVICIO_URL`          | Dirección pública de este servicio, `https://api.ejemplo.es`. Permite proponer retos desde Claude o ChatGPT. Necesita salida a `claude.ai`, `claude.com` y `chatgpt.com`. Sin ella, la conexión no aparece |
| `ARCHIVOS_CUBO`         | Nombre del cubo de S3 donde se guardan los archivos que adjuntan los clientes. Sin él no se puede adjuntar nada                                                                                            |
| `ARCHIVOS_REGION`       | Región del cubo, por ejemplo `eu-south-2`. Solo de la Unión Europea. Va junto a la anterior                                                                                                                |
| `ARCHIVOS_S3_URL`       | Dirección del servicio compatible con S3, si no es Amazon                                                                                                                                                  |
| `ARCHIVOS_DIR`          | Solo para desarrollar: una carpeta en vez del cubo. No se pueden poner los dos                                                                                                                             |
| `ANTIVIRUS_URL`         | Dónde está el antivirus, `tcp://antivirus:3310`. En producción es obligatoria si hay `ARCHIVOS_CUBO`, `ARCHIVOS_DIR` o `ANTHROPIC_API_KEY`: sin ella el servicio no arranca                                |
| `ARCHIVOS_TOPE_MB`      | Cuánto pueden ocupar los archivos de cada empresa. 5000 si no se pone                                                                                                                                      |
| `CONEXION_ORIGENES`     | De qué sitios se acepta una conexión, separados por comas. Claude y ChatGPT si no se pone                                                                                                                  |

Las tres del correo van juntas. Las claves se guardan en el alojamiento, nunca en el repositorio.

La primera carga de licitaciones descarga unos 500 MB, con la fuente a veces lenta: puede tardar una hora. Mientras
tanto la web enseña las elegidas a mano y dice que no son todas. Después, cada día son unos minutos. Si una carga
falla, queda en los registros y se repite a la hora; si pasan más de tres días, la página lo avisa.

En la web, `API_URL`, `SITE_URL` y `PUBLICADA` se dan al construir la imagen. Al arrancar solo admite `API_INTERNA`, y
no hace falta: es la dirección del servicio dentro del alojamiento, si la hay, para pedirle las licitaciones. Con
`PUBLICADA=true` se abre a buscadores; hasta entonces, todo lleva `noindex`. `WHATSAPP`, opcional, es el número al que se
escribe desde la web: sin él, el botón no sale. Cambiarlo exige construir otra imagen.

El asistente necesita salir a `api.anthropic.com`. Recibe lo que la persona ve en su zona, con los nombres, correos y
teléfonos tapados, y nunca los mensajes entre empresas. Anthropic lo conserva hasta 30 días: hay que decirlo en la
política de privacidad antes de activarlo. Lo que gasta cada empresa está en la tabla `asistente_usos`. Para apagarlo,
se quita la clave y se reinicia el servicio.

Si el cliente adjunta documentos, el asistente recibe su texto, tapado igual. Los nombres de otras personas que no están
en su zona no se pueden tapar del todo: de las tablas se quitan las columnas de personas, salvo en un PDF, y la pantalla avisa. Las fotos,
los vídeos y lo escaneado no le llegan.

Para los audios, el servicio llama a `transcribe.<región>.amazonaws.com` con sus propias credenciales de AWS, sin clave:
su rol necesita el permiso `transcribe:TranscribeAudio`. Landu no guarda el audio, pero **Amazon puede usarlo para
mejorar su servicio si no se renuncia**: hay que activar en AWS Organizations la
[política de exclusión](https://docs.aws.amazon.com/transcribe/latest/dg/opt-out.html) antes de poner `VOZ_REGION`, y
decirlo en la política de privacidad. Cada audio cuenta como una pregunta en el tope diario.

Cada documento se lee en un proceso aparte, que se corta si pasa de 400 MB. Leen dos a la vez: el servicio necesita
unos 800 MB libres además de los suyos.

## Archivos

Cada archivo llega al servicio, lo revisa el antivirus y solo entonces va al cubo. Para verlo también se pasa por el
servicio, que es quien sabe a quién pertenece: el cubo no tiene enlaces ni acceso desde internet.

- **El cubo**, solo para esto, privado, cifrado y en la Unión Europea. Cada archivo se llama con el identificador de su
  fila en `idea_archivos`.
- **Permisos del servicio**, solo sobre lo que hay dentro: `s3:PutObject`, `s3:GetObject` y `s3:DeleteObject`. Entra con
  las credenciales que tenga en AWS, sin clave.
- **Borrados:** con versiones en el cubo se puede recuperar lo que se borre por error. Las versiones antiguas tienen que
  caducar solas, y la política de privacidad tiene que decir en cuántos días.
- **Topes:** 50 MB un vídeo y 25 MB lo demás; 20 archivos por idea y `ARCHIVOS_TOPE_MB` por empresa. El de cada archivo
  está en `packages/contracts/src/busqueda.contracts.ts`. Si sube, suben con él `StreamMaxLength` y `MaxFileSize` del
  antivirus y lo que admite el proxy.
- **Disco:** cada archivo espera en `/tmp` mientras se revisa, y desaparece después aunque el servicio se corte. Con 1 GB
  libre basta para unos 15 vídeos a la vez.
- Si al quitar un archivo el cubo no responde, o una subida se corta a medias, queda apuntado en `archivos_por_borrar` y
  se vuelve a intentar cada cinco minutos cuando pasa una hora. Conviene tener un aviso sobre este texto de los registros:
  «No se ha podido guardar un archivo» (o «abrir», o «borrar»).

Para desarrollar sin nube, `ARCHIVOS_DIR` los guarda en una carpeta. Si ya hay archivos en una carpeta y se pasa a un
cubo, se copian con el mismo nombre, sin subcarpetas, antes de cambiar las variables.

## Antivirus

Cada archivo se revisa con ClamAV antes de guardarlo o de sacarle el texto. Los audios no: ni se guardan ni se abren aquí. Si lleva un virus, contraseña o no se puede revisar
entero, se borra y la persona ve por qué. Si el antivirus no contesta, no se admite ningún archivo y lo demás sigue
funcionando. Para revisarlos, los archivos no salen del alojamiento.

- Se arranca con las variables `CLAMD_CONF_…` de `compose.yml`. Sin ellas rechaza los vídeos grandes y deja pasar lo que
  no puede abrir.
- **Memoria:** usa 1,1 GB y llega a unos 1,8 GB al comprobar las firmas nuevas, una vez al día. Con 3 GB va holgado. Un
  vídeo de 300 MB tardaba unos 16 segundos con cuatro procesadores; ahora no pasan de 50 MB.
- **Red:** el servicio le habla por el puerto 3310, sin clave ni cifrado. Nadie más tiene que llegar a él, y nunca desde
  internet. Necesita salir a `database.clamav.net` para bajar las firmas.
- **Disco:** `/var/lib/clamav` guarda las firmas. Si se pierde no pasa nada: la imagen trae unas y baja las nuevas al
  arrancar. Mientras revisa, copia el archivo en `/tmp`.
- Si pasa más de una semana sin firmas nuevas, el servicio lo escribe en sus registros: «El antivirus lleva días sin
  actualizarse». Conviene tener un aviso sobre ese texto y sobre «No se ha podido revisar un archivo».

## Construir y arrancar

```bash
docker build -f infra/producto/Dockerfile --target servicio -t landu-servicio .
docker build -f infra/producto/Dockerfile --target web -t landu-web \
  --build-arg API_URL=https://api.ejemplo.es --build-arg SITE_URL=https://ejemplo.es .
```

El servicio escucha en el puerto 4000 y responde en `/health`; la web, en el 3100. Hace falta `https` delante de los
dos. Al arrancar, el servicio aplica las migraciones pendientes: si fallan, no abre y sigue la versión anterior. **Una
sola copia del servicio**, porque el límite de intentos se lleva en memoria.

Para servidores ARM se añade `--platform linux/arm64` a las dos construcciones.

## Comprobar después de publicar

1. `/health` responde y la web abre con `https`.
2. Entrar en `/panel`, crear una empresa de prueba con tu correo y pedir el enlace desde `/entrar`: tiene que llegar.
3. Enviar un reto desde la portada y ver que aparece en el panel.
4. `/licitaciones` dice cuántas hay y el día en que se comprobaron, cuando termine la primera carga.
5. Adjuntar a una idea el [archivo de prueba de EICAR](https://www.eicar.org/download-anti-malware-testfile/), que es
   inofensivo, guardado como `.txt`: tiene que rechazarlo. Y después una foto, que tiene que quedarse.
6. Restaurar una copia de la base de datos en otra vacía. Una copia que no se ha probado no cuenta.

## Cambiar de alojamiento

Todo lo que se despliega son dos imágenes de Docker, el antivirus, un PostgreSQL y un cubo de archivos, y toda la configuración son variables. El
cubo puede ser de cualquier proveedor compatible con S3: su dirección se pone en `ARCHIVOS_S3_URL` y su clave en
`AWS_ACCESS_KEY_ID` y `AWS_SECRET_ACCESS_KEY`. Antes hay que probar que admite las subidas del SDK de AWS. Para moverse: bajar el tiempo de vida del DNS, parar el servicio, `pg_dump` y `pg_restore`
en la base nueva, copiar los archivos con el mismo nombre, arrancar las mismas imágenes con las mismas variables (revisando `IP_HEADER`), comprobar lo de
arriba y cambiar el DNS. Si no cambia el dominio, la web no hay que volver a construirla.

## Volver atrás

Se arranca la imagen anterior. Las de antes de `ARCHIVOS_CUBO` solo saben leer de una carpeta: para volver a una de ellas,
primero se copia el cubo a esa carpeta, con los mismos nombres, y se pone `ARCHIVOS_DIR`. Las migraciones no se deshacen: por eso los cambios que rompen van en dos pasos. Un proveedor que guarde su
perfil con la imagen anterior pierde los casos y las habilidades que hubiera contado, y tendrá que volver a escribirlos.
