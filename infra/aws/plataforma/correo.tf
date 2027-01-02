# El envío de los avisos. El buzón del dominio sigue donde estaba: aquí no se recibe nada.
locals {
  # Solo para los correos devueltos. Aparte, para no tocar el MX ni el SPF del dominio.
  dominio_rebotes = "avisos.${var.dominio_correo}"
}

resource "aws_sesv2_configuration_set" "correo" {
  count                  = var.dominio_correo == "" ? 0 : 1
  configuration_set_name = "plataformas-${var.nombre}"

  # A quien rebota o se queja no se le vuelve a escribir: hacerlo estropea la fama del dominio.
  suppression_options {
    suppressed_reasons = ["BOUNCE", "COMPLAINT"]
  }
  delivery_options {
    tls_policy = "REQUIRE"
  }
}

resource "aws_sesv2_email_identity" "correo" {
  count                  = var.dominio_correo == "" ? 0 : 1
  email_identity         = var.dominio_correo
  configuration_set_name = aws_sesv2_configuration_set.correo[0].configuration_set_name
}

resource "aws_sesv2_email_identity_mail_from_attributes" "correo" {
  count            = var.dominio_correo == "" ? 0 : 1
  email_identity   = aws_sesv2_email_identity.correo[0].email_identity
  mail_from_domain = local.dominio_rebotes
}

# El servicio solo puede enviar, y solo desde ese dominio.
resource "aws_iam_role_policy" "correo" {
  count = var.dominio_correo == "" ? 0 : 1
  name  = "correo"
  role  = aws_iam_role.archivos.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = ["ses:SendEmail", "ses:SendRawEmail"]
      Resource = [
        "arn:aws:ses:eu-south-2:${var.cuenta}:identity/${var.dominio_correo}",
        "arn:aws:ses:eu-south-2:${var.cuenta}:configuration-set/plataformas-${var.nombre}",
      ]
    }]
  })
}

output "registros_correo" {
  value = var.dominio_correo == "" ? [] : concat(
    [for t in flatten(aws_sesv2_email_identity.correo[0].dkim_signing_attributes[*].tokens) :
      "CNAME ${t}._domainkey.${var.dominio_correo} ${t}.dkim.eu-south-2.amazonses.com"
    ],
    [
      "MX ${local.dominio_rebotes} 10 feedback-smtp.eu-south-2.amazonses.com",
      "TXT ${local.dominio_rebotes} v=spf1 include:amazonses.com ~all",
      "TXT _dmarc.${var.dominio_correo} v=DMARC1; p=none",
    ],
  )
}
