# Poner en marcha el producto

La web (`apps/site`), el servicio (`apps/api`, arranque `main-retos`) y una base de datos PostgreSQL 16. Lo que hay
en `infra/` fuera de esta carpeta es de la demo y no se usa.

## Qué hace falta

- Un dominio con la web y el servicio debajo: por ejemplo `ejemplo.es` y `api.ejemplo.es`. Con dominios distintos el
  navegador no guarda la sesión y nadie puede entrar en la zona.
- PostgreSQL 16 con las extensiones `pgcrypto` y `vector`, en la Unión Europea y con copias diarias.
- Una cuenta de correo de envío (SMTP) con el dominio verificado (SPF, DKIM y DMARC). Sin ella todo funciona, pero no
  salen avisos y los enlaces de acceso se copian a mano desde el panel.

## Variables

| Servicio       | Qué es                                                                                                                |
| -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL` | Conexión a la base de datos                                                                                           |
| `CORS_ORIGIN`  | Dirección de la web, `https://ejemplo.es`                                                                             |
| `WEB_URL`      | La misma, para los enlaces de los correos. Solo hace falta si `CORS_ORIGIN` lleva varias                              |
| `PANEL_CLAVE`  | Clave del panel, de 16 caracteres o más. Sin ella, el panel está cerrado                                              |
| `IP_HEADER`    | Cabecera donde el alojamiento pone la IP de quien entra. Sin ella, el límite de intentos cuenta a todos como uno solo |
| `SMTP_URL`     | `smtps://usuario:clave@servidor:465`                                                                                  |
| `AVISOS_DE`    | Remitente de los correos                                                                                              |
| `AVISOS_PARA`  | Quién recibe en Landu los retos y solicitudes nuevos                                                                  |

Las tres del correo van juntas. Las claves se guardan en el alojamiento, nunca en el repositorio.

La web no tiene variables al arrancar: `API_URL`, `SITE_URL` y `PUBLICADA` se dan al construir la imagen. Con
`PUBLICADA=true` se abre a buscadores; hasta entonces, todo lleva `noindex`.

## Construir y arrancar

```bash
docker build -f infra/producto/Dockerfile --target servicio -t landu-servicio .
docker build -f infra/producto/Dockerfile --target web -t landu-web \
  --build-arg API_URL=https://api.ejemplo.es --build-arg SITE_URL=https://ejemplo.es .
```

El servicio escucha en el puerto 4000 y responde en `/health`; la web, en el 3100. Hace falta `https` delante de los
dos. Al arrancar, el servicio aplica las migraciones pendientes: si fallan, no abre y sigue la versión anterior. **Una
sola copia del servicio**, porque el límite de intentos se lleva en memoria.

## Comprobar después de publicar

1. `/health` responde y la web abre con `https`.
2. Entrar en `/panel`, crear una empresa de prueba con tu correo y pedir el enlace desde `/entrar`: tiene que llegar.
3. Enviar un reto desde la portada y ver que aparece en el panel.
4. Restaurar una copia de la base de datos en otra vacía. Una copia que no se ha probado no cuenta.

## Volver atrás

Se arranca la imagen anterior. Las migraciones no se deshacen: por eso los cambios que rompen van en dos pasos.
