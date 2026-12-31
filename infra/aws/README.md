# AWS como código

La infraestructura del producto en Terraform, preparada para varias plataformas. Las imágenes Docker las construye
`infra/producto/`.

- `compartido/`: red, balanceador, certificados, alertas y límite de gasto. Una vez para todas.
- `plataforma/`: contenedores, base de datos, disco de archivos, claves y permisos. Una vez por plataforma.

Las plataformas comparten la red y el balanceador, para no pagarlos varias veces. No comparten base de datos, claves,
permisos ni contenedores, y ninguna puede entrar en la base de datos de otra.

## Antes de empezar

- Una cuenta de AWS en plan de pago, creada con el [registro avanzado](https://signin.aws.amazon.com/signup?request_type=register).
  El registro nuevo no deja usar la región de España, que además hay que activar (`eu-south-2`).
- En GitHub, el entorno `aws` con aprobación obligatoria y solo para `main`, y el entorno `aws-lectura`, solo para
  `main`. **Antes que el paso siguiente:** sin la aprobación, quien pueda subir una rama podría cambiar la cuenta.
- `acceso.yml`, subido una vez en CloudFormation en la región de España. Deja entrar a este repositorio sin claves
  permanentes, crea el cubo del estado y pone un tope a los permisos. Terraform no funciona sin él.
- El dominio, con acceso a la empresa donde se compró, y sus registros actuales copiados en `registros`. Lo que no se
  copie deja de funcionar, empezando por el correo.
- Terraform 1.11 o posterior.

## Primera vez

Crear recursos cuesta dinero desde el primer día. `ejemplo.tfvars` se copia a `landu.tfvars`, que no se sube.

1. Iniciar Terraform con el cubo del estado, que lleva el número de la cuenta:

   ```bash
   terraform init -backend-config="bucket=plataformas-estado-CUENTA" -backend-config="key=plataformas" \
     -backend-config="region=eu-south-2" -backend-config="use_lockfile=true"
   ```

2. Crear solo el dominio y sus registros, que no afecta a nada mientras no se cambien los servidores de nombres:

   ```bash
   terraform apply -var-file=landu.tfvars -target=module.compartido.aws_route53_zone.plataforma \
     -target=module.compartido.aws_route53_record.propio
   ```

   Preguntar a uno de los `servidores_de_nombres` nuevos por cada registro y comprobar que responde lo mismo que el
   actual. Si el dominio tiene DNSSEC, **quitarlo primero** en la empresa donde se compró y esperar un día: si no, el
   dominio entero deja de responder, correo incluido. Después, poner allí los servidores nuevos.

3. `terraform apply -var-file=landu.tfvars`. Crea todo, certificados incluidos, sin arrancar nada: aún no hay
   imágenes. Confirmar el correo de alertas.
4. Construir las imágenes para ARM (`--platform linux/arm64`), con una etiqueta nueva en cada versión, y subirlas a
   las direcciones de `imagenes_landu`. Copiar también allí, una vez, el antivirus `clamav/clamav-debian:1.5` para ARM
   con la etiqueta `1.5`.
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
