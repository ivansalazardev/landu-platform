resource "aws_security_group" "balanceador" {
  name        = "balanceador"
  description = "Entrada publica por HTTP y HTTPS"
  vpc_id      = aws_vpc.red.id
}

resource "aws_vpc_security_group_ingress_rule" "publico" {
  for_each = toset(["80", "443"])

  security_group_id = aws_security_group.balanceador.id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = tonumber(each.key)
  to_port           = tonumber(each.key)
}

resource "aws_vpc_security_group_egress_rule" "hacia_la_red" {
  security_group_id = aws_security_group.balanceador.id
  cidr_ipv4         = aws_vpc.red.cidr_block
  ip_protocol       = "-1"
}

resource "aws_lb" "entrada" {
  name                       = "plataformas"
  load_balancer_type         = "application"
  security_groups            = [aws_security_group.balanceador.id]
  subnets                    = aws_subnet.publica[*].id
  drop_invalid_header_fields = true
  enable_deletion_protection = true
  # Los envíos de archivos grandes pueden quedarse un rato sin mandar nada.
  idle_timeout = 300
}

resource "aws_acm_certificate" "plataforma" {
  for_each = var.dominios

  domain_name               = each.value.direcciones[0]
  subject_alternative_names = slice(each.value.direcciones, 1, length(each.value.direcciones))
  validation_method         = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_acm_certificate_validation" "plataforma" {
  for_each = var.dominios

  certificate_arn = aws_acm_certificate.plataforma[each.key].arn

  depends_on = [aws_route53_record.validacion]
}

resource "aws_lb_listener" "http" {
  load_balancer_arn = aws_lb.entrada.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "redirect"

    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

resource "aws_lb_listener" "https" {
  load_balancer_arn = aws_lb.entrada.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = aws_acm_certificate_validation.plataforma[local.principal].certificate_arn

  # Una dirección que no es de ninguna plataforma no llega a ninguna.
  default_action {
    type = "fixed-response"

    fixed_response {
      content_type = "text/plain"
      status_code  = "404"
    }
  }
}

locals {
  principal = sort(keys(var.dominios))[0]
}

resource "aws_lb_listener_certificate" "resto" {
  for_each = { for nombre, d in var.dominios : nombre => d if nombre != local.principal }

  listener_arn    = aws_lb_listener.https.arn
  certificate_arn = aws_acm_certificate_validation.plataforma[each.key].certificate_arn
}
