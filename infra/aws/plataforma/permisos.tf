# Dos papeles, además del de noche.tf. El de la máquina: dejar copias, recoger entregas y pedir el otro. El del servicio: solo los archivos.
# Ninguno puede pasar del tope de acceso.yml.
locals {
  tope = "arn:aws:iam::${var.cuenta}:policy/plataformas-limite"
}

resource "aws_iam_role" "maquina" {
  name                 = "${var.nombre}-maquina"
  path                 = "/plataformas/"
  permissions_boundary = local.tope
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "ec2.amazonaws.com" }
    }]
  })
}

resource "aws_iam_instance_profile" "maquina" {
  name = "${var.nombre}-maquina"
  path = "/plataformas/"
  role = aws_iam_role.maquina.name
}

# Lo que pide Session Manager, que sustituye a tener un puerto abierto. Es la política de AWS sin el permiso de leer
# cualquier parámetro: con ella, una plataforma vería las claves de otra.
resource "aws_iam_role_policy" "administrar" {
  name = "session-manager"
  role = aws_iam_role.maquina.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = [
        "ssm:UpdateInstanceInformation", "ssm:UpdateInstanceAssociationStatus", "ssm:UpdateAssociationStatus",
        "ssm:ListAssociations", "ssm:ListInstanceAssociations", "ssm:GetDeployablePatchSnapshotForInstance",
        "ssm:GetDocument", "ssm:DescribeDocument", "ssm:GetManifest", "ssmmessages:*", "ec2messages:*",
      ]
      Resource = "*"
    }]
  })
}

resource "aws_iam_role_policy" "maquina" {
  name = "copias-y-entregas"
  role = aws_iam_role.maquina.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Effect   = "Allow"
        Action   = ["s3:GetObject", "s3:PutObject"]
        Resource = "arn:aws:s3:::${local.cubo_copias}/*"
      },
      {
        Effect   = "Allow"
        Action   = "s3:ListBucket"
        Resource = "arn:aws:s3:::${local.cubo_copias}"
      },
      {
        Effect   = "Allow"
        Action   = "ssm:GetParameter"
        Resource = "arn:aws:ssm:eu-south-2:${var.cuenta}:parameter/plataformas/${var.nombre}/*"
      },
      {
        Effect    = "Allow"
        Action    = "kms:Decrypt"
        Resource  = "*"
        Condition = { StringEquals = { "kms:ViaService" = "ssm.eu-south-2.amazonaws.com" } }
      },
      {
        Effect   = "Allow"
        Action   = "sts:AssumeRole"
        Resource = aws_iam_role.archivos.arn
      },
    ]
  })
}

resource "aws_iam_role" "archivos" {
  name                 = "${var.nombre}-archivos"
  path                 = "/plataformas/"
  permissions_boundary = local.tope
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { AWS = aws_iam_role.maquina.arn }
    }]
  })
}

# Ni listar, ni leer versiones, ni borrarlas.
resource "aws_iam_role_policy" "archivos" {
  name = "archivos"
  role = aws_iam_role.archivos.name
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
      Resource = "arn:aws:s3:::${local.cubo_archivos}/*"
    }]
  })
}
