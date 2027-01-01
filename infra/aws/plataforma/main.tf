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
variable "maquina" { type = string }
variable "avisos" { type = string }

resource "aws_lightsail_instance" "maquina" {
  name              = var.maquina
  availability_zone = "eu-south-2a"
  blueprint_id      = "ubuntu_24_04"
  bundle_id         = var.tamano
  user_data         = templatefile("${path.module}/arranque.sh", { cubo = aws_lightsail_bucket.copias.name })

  # Copia de la máquina entera cada noche. AWS guarda las siete últimas.
  add_on {
    type          = "AutoSnapshot"
    snapshot_time = "02:00"
    status        = "Enabled"
  }

  lifecycle {
    # Dentro está la base de datos: nada de lo que se cambie aquí puede borrarla sin querer.
    prevent_destroy = true
    # Solo se usa al crearla. Cambiarlo después crearía otra máquina vacía.
    ignore_changes = [user_data]
  }
}

resource "aws_lightsail_static_ip" "ip" {
  name = var.nombre
}

resource "aws_lightsail_static_ip_attachment" "ip" {
  static_ip_name = aws_lightsail_static_ip.ip.name
  instance_name  = aws_lightsail_instance.maquina.name
}

# Desde internet, solo la web. Para administrarla, solo la consola de Lightsail, que pide entrar en la cuenta. Al publicar
# se deja entrar además al equipo que publica, mientras dura: ver enviar.sh.
resource "aws_lightsail_instance_public_ports" "web" {
  instance_name = aws_lightsail_instance.maquina.name

  dynamic "port_info" {
    for_each = [80, 443]
    content {
      protocol   = "tcp"
      from_port  = port_info.value
      to_port    = port_info.value
      cidrs      = ["0.0.0.0/0"]
      ipv6_cidrs = ["::/0"]
    }
  }

  port_info {
    protocol          = "tcp"
    from_port         = 22
    to_port           = 22
    cidr_list_aliases = ["lightsail-connect"]
  }
}

# Las copias de cada hora, fuera de la máquina.
resource "aws_lightsail_bucket" "copias" {
  name      = "${var.nombre}-copias-${var.cuenta}"
  bundle_id = "small_1_0"

  lifecycle {
    prevent_destroy = true
  }
}

# Deja entrar a la máquina sin claves guardadas.
resource "aws_lightsail_bucket_resource_access" "maquina" {
  bucket_name   = aws_lightsail_bucket.copias.name
  resource_name = aws_lightsail_instance.maquina.name
}

# Pregunta cada 30 segundos desde fuera. La máquina también responde mal si faltan copias o sitio: ver servidor/vigilar.sh.
resource "aws_route53_health_check" "viva" {
  provider          = aws.global
  type              = "HTTP"
  ip_address        = aws_lightsail_static_ip.ip.ip_address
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
  value = aws_lightsail_static_ip.ip.ip_address
}
