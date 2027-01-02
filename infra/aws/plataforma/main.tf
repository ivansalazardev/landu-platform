terraform {
  required_providers {
    aws = {
      source                = "hashicorp/aws"
      configuration_aliases = [aws.global]
    }
  }
}

variable "nombre" { type = string }
variable "cuenta" { type = string }
variable "dominio_api" { type = string }
variable "tamano" { type = string }
variable "avisos" { type = string }
variable "dominio_correo" {
  type    = string
  default = ""
}

locals {
  cubo_copias   = "plataformas-${var.nombre}-copias-${var.cuenta}"
  cubo_archivos = "plataformas-${var.nombre}-archivos-${var.cuenta}"
}

data "aws_ssm_parameter" "ubuntu" {
  name = "/aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id"
}

# La red que trae cada cuenta. Con una sola máquina no hace falta otra.
data "aws_vpc" "red" {
  default = true
}

# Desde internet solo se llega a la web. Para administrarla no hay ningún puerto: se entra por Session Manager.
resource "aws_security_group" "web" {
  name        = "plataformas-${var.nombre}"
  description = "Solo la web"
  vpc_id      = data.aws_vpc.red.id
}

resource "aws_vpc_security_group_ingress_rule" "web" {
  for_each          = toset(["80", "443"])
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = each.key
  to_port           = each.key
}

resource "aws_vpc_security_group_egress_rule" "salida" {
  security_group_id = aws_security_group.web.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

resource "aws_instance" "maquina" {
  ami                     = data.aws_ssm_parameter.ubuntu.insecure_value
  instance_type           = var.tamano
  iam_instance_profile    = aws_iam_instance_profile.maquina.name
  vpc_security_group_ids  = [aws_security_group.web.id]
  disable_api_termination = true
  tags                    = { Name = var.nombre }
  volume_tags             = { Name = var.nombre }

  user_data = templatefile("${path.module}/arranque.sh", {
    cubo = local.cubo_copias
    rol  = aws_iam_role.archivos.arn
  })

  root_block_device {
    volume_type           = "gp3"
    volume_size           = 30
    encrypted             = true
    delete_on_termination = false
  }

  # Los contenedores no llegan a los permisos de la máquina: están a un salto más.
  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 1
  }

  # Con mucho trabajo seguido va más lenta, en lugar de costar más.
  credit_specification {
    cpu_credits = "standard"
  }

  # Si arranca sin permisos, tarda en volver a pedirlos.
  depends_on = [aws_iam_role_policy.administrar, aws_iam_role_policy.maquina]

  lifecycle {
    # Dentro está la base de datos: nada de lo que se cambie aquí puede borrarla sin querer.
    prevent_destroy = true
    # Solo se usan al crearla. Cambiarlos después crearía otra máquina vacía.
    ignore_changes = [ami, user_data]
  }
}

resource "aws_eip" "ip" {
  instance = aws_instance.maquina.id
  tags     = { Name = var.nombre }
}

# Pregunta cada 30 segundos desde fuera. La máquina también responde mal si faltan copias o sitio: ver servidor/vigilar.sh.
resource "aws_route53_health_check" "viva" {
  provider          = aws.global
  type              = "HTTP"
  ip_address        = aws_eip.ip.public_ip
  fqdn              = var.dominio_api
  port              = 80
  resource_path     = "/vigilancia"
  request_interval  = 30
  failure_threshold = 3
  tags              = { Name = var.nombre }
}

resource "aws_cloudwatch_metric_alarm" "caida" {
  provider            = aws.global
  alarm_name          = "${var.nombre}-no-responde"
  alarm_description   = "No responde, lleva horas sin copia o se queda sin sitio. Ver infra/aws/README.md."
  namespace           = "AWS/Route53"
  metric_name         = "HealthCheckStatus"
  dimensions          = { HealthCheckId = aws_route53_health_check.viva.id }
  statistic           = "Minimum"
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  period              = 60
  evaluation_periods  = 5
  treat_missing_data  = "breaching"
  alarm_actions       = [var.avisos]
  ok_actions          = [var.avisos]
}

output "ip" {
  value = aws_eip.ip.public_ip
}
