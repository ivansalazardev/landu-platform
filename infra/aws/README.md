# AWS como código

Cada plataforma, en una máquina propia de Amazon Lightsail en España, con Docker: entrada con https, web, servicio y
base de datos. Es el montaje barato para empezar: unos 15 USD al mes, sin impuestos.

- `acceso.yml`: deja entrar a este repositorio en la cuenta, sin claves permanentes. Se sube una vez.
- `*.tf` y `plataforma/`: la máquina, su IP, el cubo de copias, el aviso de caída y el de gasto.
- `servidor/`: lo que corre dentro. `enviar.sh` lo lleva hasta allí.
- `.github/workflows/aws.yml`: lo pone en marcha, siempre a mano y con aprobación.

## A qué se renuncia

- **Si la máquina falla, todo se para** hasta que se restaura. Llega un correo en unos diez minutos.
- **Se puede perder hasta una hora de datos**, lo que pase desde la última copia.
- **Al publicar hay un corte** de unos segundos, y otro de madrugada cuando un arreglo del sistema pide reiniciar.
- **Al disco no se le ha confirmado el cifrado** en la documentación. Comprobarlo antes de guardar datos de clientes.

## Primera vez

1. La cuenta de AWS, con la región de España activada (`eu-south-2`), y los entornos de GitHub `aws`, con aprobación
   obligatoria, y `aws-lectura`. Los dos solo para `main`. **Antes que el paso siguiente:** sin la aprobación, quien
   pueda subir una rama podría cambiar la cuenta.
2. Subir `acceso.yml` en CloudFormation, en la región de España.
3. En GitHub, en los ajustes del repositorio:

   | Dónde                   | Nombre           | Qué es                                                           |
   | ----------------------- | ---------------- | ---------------------------------------------------------------- |
   | Secreto del repositorio | `AWS_CUENTA`     | El número de la cuenta                                           |
   | Secreto del repositorio | `CORREO_ALERTAS` | Quién recibe los avisos de caída y de gasto                      |
   | Secreto de `aws`        | `PANEL_CLAVE`    | Clave del panel, de 16 caracteres o más                          |
   | Secreto de `aws`        | `SMTP_URL`       | `smtps://usuario:clave@servidor:465`. Sin él no salen correos    |
   | Secreto de `aws`        | `AVISOS_PARA`    | Quién recibe los retos nuevos. Va junto al anterior              |
   | Variable                | `AVISOS_DE`      | Remitente de los correos. Va junto a los dos anteriores          |
   | Variable                | `DOMINIO`        | `ejemplo.es`. El servicio va en `api.ejemplo.es`                 |
   | Variable                | `WEB_PUBLICADA`  | `true` para abrirla a buscadores. Hasta entonces lleva `noindex` |

4. En GitHub, **Actions → AWS → infraestructura**. Enseña qué va a crear y espera la aprobación. Desde aquí cuesta dinero.
   Confirmar el correo de alertas que manda AWS. El aviso de caída suena hasta que se publica por primera vez.
5. Donde se compró el dominio, añadir tres registros `A` con la IP que sale al final: el dominio, `www` y `api`. No se
   cambia nada más: el correo sigue igual y el dominio no se mueve.
6. **Actions → AWS → publicar.** Los certificados https se piden solos cuando el dominio ya apunta a la máquina.

## Publicar y volver atrás

**Actions → AWS → publicar** lleva lo que haya en `main`. Antes guarda una copia de la base de datos. Si la versión nueva
no funciona, vuelve sola la anterior, con su configuración y sus ajustes. Las migraciones no se deshacen: por eso los cambios que rompen van en dos pasos.

## Copias

- **Cada hora**, la base de datos va a un cubo aparte: las 24 últimas horas y los 31 últimos días.
- **Cada noche**, AWS copia la máquina entera y guarda las siete últimas. **Se borran si se borra la máquina:** antes de
  quitar una, hay que guardar la última desde la consola (**Keep snapshot**).

Para restaurar, se entra en la máquina desde la consola de Lightsail (**Connect using SSH**):

```bash
date -u                                             # las copias van en hora UTC: una o dos menos que en España
sudo /opt/plataforma/actual/restaurar.sh horas/15   # o dias/03, o aparte/antes-de-publicar-FECHA
```

Enseña la fecha de la copia y pide confirmación. Si la copia no entra entera, no cambia nada. Lo que había queda en
`aparte/antes-de-restaurar-FECHA`, por si hay que deshacerlo. Si la máquina se ha perdido, se crea otra desde la
copia de la noche y encima se restaura la última hora. **Una copia que no se ha probado no cuenta:** hay que ensayarlo en
AWS antes de tener clientes.

## Cuando avisa

El aviso salta si la máquina o el servicio no responden, si la web o el certificado fallan, si pasan tres horas sin copia o si el disco pasa del 85 %. En la
máquina: `sudo journalctl -u plataforma-vigilar -u plataforma-copia -n 50` y
`sudo docker logs --tail 100 plataforma-servicio-1` (o `-web-1`, `-entrada-1`, `-db-1`). Si falló una publicación, sus
registros están en `/opt/plataforma/ultimo-fallo.log`.

## Crecer

La máquina no se puede agrandar: se crea otra mayor desde una copia, con unos minutos de corte. Terraform se niega a
borrar la que hay, a propósito, porque dentro está la base de datos.

1. En la máquina, `sudo docker stop plataforma-web-1 plataforma-servicio-1`, para que no entren datos que se perderían.
   Desde aquí la web no responde.
2. En la consola de Lightsail, copia manual de la máquina y crear otra desde ella, más grande, con otro nombre (`landu-2`).
3. En GitHub, las variables `MAQUINA` (`landu-2`) y `TAMANO` (`medium_3_0`, 4 GB; `large_3_0`, 8 GB).
4. Desde AWS CloudShell, `terraform state rm` de la máquina antigua e `import` de la nueva. Al aplicar, la IP pasa a la nueva.
5. Arrancar allí los dos contenedores, comprobar y borrar la antigua a mano.

La zona privada con archivos, el asistente y los audios no entran en este montaje: necesitan el antivirus y una máquina de
4 GB como mínimo. Si algún día hace falta que no se pare nunca, el montaje con balanceador y base de datos gestionada está
escrito en el historial, en `bcf9f10`.

## Otra plataforma

Otra entrada en `TF_VAR_plataformas` le da su máquina, su IP, su cubo y su aviso. Lo que corre dentro lo publica su propio
repositorio.

## Comprobar sin cuenta de AWS

```bash
terraform init -backend=false && terraform validate -no-tests && terraform test
sudo infra/aws/tests/servidor.sh   # desde la raíz, con las imágenes construidas con la etiqueta v1
```
