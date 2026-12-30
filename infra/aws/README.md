# AWS como código

La infraestructura del producto en Terraform, preparada para varias plataformas. Las imágenes Docker las construye
`infra/producto/`.

- `compartido/`: red, balanceador, certificados, alertas y límite de gasto. Una vez para todas.
- `plataforma/`: contenedores, base de datos, disco de archivos, claves y permisos. Una vez por plataforma.

Las plataformas comparten la red y el balanceador, para no pagarlos varias veces. No comparten base de datos, claves,
permisos ni contenedores, y ninguna puede entrar en la base de datos de otra.

## Antes de empezar

- Una cuenta de AWS con la región de España (`eu-south-2`) activada y un usuario con permisos de administración.
- Terraform 1.11 o posterior.
- Un cubo de S3 privado y con versiones para guardar el estado. Se crea a mano una sola vez.
- El dominio, con acceso a la empresa donde se compró. Sus registros pasan a gestionarse aquí: si ya tiene web o
  correo, antes hay que copiarlos.
- En la imagen del servicio, el certificado de las bases de datos de AWS en `/app/rds.pem`.

## Primera vez

Crear recursos cuesta dinero desde el primer día. `ejemplo.tfvars` se copia a `landu.tfvars`, que no se sube.

1. Iniciar Terraform con el cubo del estado:

   ```bash
   terraform init -backend-config="bucket=CUBO" -backend-config="key=plataformas" \
     -backend-config="region=eu-south-2" -backend-config="use_lockfile=true"
   ```

2. `terraform apply -var-file=landu.tfvars -target=module.compartido.aws_route53_zone.plataforma` y poner los
   `servidores_de_nombres` que salen en la empresa donde se compró el dominio. El cambio puede tardar horas.
3. `terraform apply -var-file=landu.tfvars`. Crea todo, certificados incluidos, sin arrancar nada: aún no hay
   imágenes. Confirmar el correo de alertas.
4. Construir las imágenes para ARM (`--platform linux/arm64`), con una etiqueta nueva en cada versión, y subirlas a
   las direcciones de `imagenes_landu`.
5. Poner esa etiqueta en `version` y volver a aplicar.

La clave del panel se genera sola: se lee en Secrets Manager, `landu/PANEL_CLAVE`. Para activar el correo, primero se
escribe `landu/SMTP_URL` allí y después se rellena `correo`. El asistente se activa igual, con `landu/ANTHROPIC_API_KEY` y
`asistente`; tiene coste por uso.

Para que admita audios se añade `region_voz`. **Antes** hay que activar en AWS Organizations la
[exclusión de los servicios de IA](https://docs.aws.amazon.com/transcribe/latest/dg/opt-out.html), que impide a Amazon
usar esos audios para mejorar su servicio. Aquí no se comprueba.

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
