resource "aws_security_group" "bd" {
  name        = "${var.nombre}-bd"
  description = "Base de datos de ${var.nombre}"
  vpc_id      = var.compartido.vpc_id
}

# Solo entran los servicios de esta plataforma que la usan.
resource "aws_vpc_security_group_ingress_rule" "bd" {
  for_each = { for nombre, s in var.servicios : nombre => s if s.base_de_datos }

  security_group_id            = aws_security_group.bd.id
  referenced_security_group_id = aws_security_group.servicio[each.key].id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

# Las claves son efímeras: Terraform las escribe en AWS y no las guarda en su estado. Para cambiar la
# de la base de datos se sube `version_clave`; cambia a la vez en los dos sitios.
locals {
  version_clave = 1
}

ephemeral "random_password" "bd" {
  length  = 40
  special = false
}

resource "aws_db_instance" "bd" {
  identifier     = var.nombre
  engine         = "postgres"
  engine_version = "16"
  instance_class = var.tamano_bd
  db_name        = replace(var.nombre, "-", "_")

  username            = "administrador"
  password_wo         = ephemeral.random_password.bd.result
  password_wo_version = local.version_clave

  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type          = "gp3"
  storage_encrypted     = true

  db_subnet_group_name   = var.compartido.grupo_subredes_bd
  vpc_security_group_ids = [aws_security_group.bd.id]
  publicly_accessible    = false

  backup_retention_period   = 14
  copy_tags_to_snapshot     = true
  deletion_protection       = true
  skip_final_snapshot       = false
  final_snapshot_identifier = "${var.nombre}-final"

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_secretsmanager_secret" "bd" {
  name = "${var.nombre}/DATABASE_URL"
}

# La conexión va cifrada y comprueba que al otro lado está AWS; el certificado va en la imagen.
resource "aws_secretsmanager_secret_version" "bd" {
  secret_id = aws_secretsmanager_secret.bd.id
  secret_string_wo = join("", [
    "postgresql://${aws_db_instance.bd.username}:${ephemeral.random_password.bd.result}",
    "@${aws_db_instance.bd.endpoint}/${aws_db_instance.bd.db_name}",
    "?sslmode=verify-full&sslrootcert=/app/rds.pem",
  ])
  secret_string_wo_version = local.version_clave
}

resource "aws_secretsmanager_secret" "otro" {
  for_each = toset(concat(var.secretos_generados, var.secretos_a_mano))

  name = "${var.nombre}/${each.key}"
}

ephemeral "random_password" "generado" {
  for_each = toset(var.secretos_generados)

  length  = 32
  special = false
}

resource "aws_secretsmanager_secret_version" "generado" {
  for_each = toset(var.secretos_generados)

  secret_id                = aws_secretsmanager_secret.otro[each.key].id
  secret_string_wo         = ephemeral.random_password.generado[each.key].result
  secret_string_wo_version = 1
}
