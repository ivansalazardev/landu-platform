# AWS como código

La infraestructura del producto en Terraform, preparada para varias plataformas. Las imágenes Docker las construye
`infra/producto/`, que llega con el PR 47.

- `compartido/`: red, balanceador, certificados, alertas y límite de gasto. Una vez para todas.
- `plataforma/`: contenedores, base de datos, claves y permisos de una plataforma. Una vez por plataforma.

Las plataformas comparten la red y el balanceador, para no pagarlos varias veces. No comparten base de datos, claves,
permisos ni contenedores, y ninguna puede entrar en la base de datos de otra.

## Antes de empezar

- Una cuenta de AWS con la región de España (`eu-south-2`) activada y un usuario con permisos de administración.
- Terraform 1.11 o posterior.
- Un cubo de S3 privado y con versiones para guardar el estado. Se crea a mano una sola vez.
- El dominio, con acceso a sus registros DNS.
- En la imagen del servicio, el certificado de las bases de datos de AWS en `/app/rds.pem`.

## Primera vez

Crear recursos cuesta dinero desde el primer día. `ejemplo.tfvars` se copia a `landu.tfvars`, que no se sube.

1. Iniciar Terraform con el cubo del estado:

   ```bash
   terraform init -backend-config="bucket=CUBO" -backend-config="key=plataformas" \
     -backend-config="region=eu-south-2" -backend-config="use_lockfile=true"
   ```

2. Pedir los certificados con
   `terraform apply -var-file=landu.tfvars -target=module.compartido.aws_acm_certificate.plataforma` y crear en el
   dominio los registros que salen en `dns`.
3. `terraform apply -var-file=landu.tfvars`. Crea todo, sin arrancar nada: aún no hay imágenes. Apuntar los dominios a
   `destino_de_la_web` y confirmar el correo de alertas.
4. Construir las imágenes para ARM (`--platform linux/arm64`), con una etiqueta nueva en cada versión, y subirlas a
   las direcciones de `imagenes_landu`.
5. Poner esa etiqueta en `version` y volver a aplicar.

La clave del panel se genera sola: se lee en Secrets Manager, `landu/PANEL_CLAVE`. Para activar el correo, primero se
escribe `landu/SMTP_URL` allí y después se rellena `correo`.

## Publicar y volver atrás

Cambiar `version` y aplicar. Si la nueva no responde, AWS vuelve a la anterior. Para volver a mano, se pone la etiqueta
anterior; se guardan las 20 últimas.

## Añadir otra plataforma

En `main.tf`, sus dominios en `dominios` y otro bloque `module` con otro `nombre` y otra `prioridad` (200, 300…).

## Comprobar sin cuenta de AWS

```bash
terraform fmt -check -recursive
terraform init -backend=false
terraform validate
terraform test
```
