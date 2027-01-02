# Copia del disco entero cada noche, con las siete últimas guardadas. No se borran con la máquina.
resource "aws_iam_role" "noche" {
  name                 = "${var.nombre}-noche"
  path                 = "/plataformas/"
  permissions_boundary = local.tope
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "dlm.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "noche" {
  role       = aws_iam_role.noche.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AWSDataLifecycleManagerServiceRole"
}

resource "aws_dlm_lifecycle_policy" "noche" {
  description        = "Disco de ${var.nombre} cada noche"
  execution_role_arn = aws_iam_role.noche.arn
  state              = "ENABLED"

  policy_details {
    resource_types = ["VOLUME"]
    target_tags    = { Name = var.nombre }

    schedule {
      name      = "cada noche"
      copy_tags = true
      create_rule {
        interval      = 24
        interval_unit = "HOURS"
        times         = ["02:00"]
      }
      retain_rule {
        count = 7
      }
    }
  }
}
