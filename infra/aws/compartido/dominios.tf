# Los registros de cada dominio se llevan aquí. En la empresa donde se compró solo se cambian los servidores de nombres.
resource "aws_route53_zone" "plataforma" {
  for_each = var.dominios

  name = each.value.zona
}

locals {
  direcciones = merge([
    for nombre, d in var.dominios : { for direccion in d.direcciones : direccion => nombre }
  ]...)

  validacion = {
    for direccion, nombre in local.direcciones : direccion => one([
      for v in aws_acm_certificate.plataforma[nombre].domain_validation_options : v if v.domain_name == direccion
    ])
  }
}

resource "aws_route53_record" "validacion" {
  for_each = local.direcciones

  zone_id = aws_route53_zone.plataforma[each.value].zone_id
  name    = local.validacion[each.key].resource_record_name
  type    = local.validacion[each.key].resource_record_type
  records = [local.validacion[each.key].resource_record_value]
  ttl     = 300
}

resource "aws_route53_record" "direccion" {
  for_each = local.direcciones

  zone_id = aws_route53_zone.plataforma[each.value].zone_id
  name    = each.key
  type    = "A"

  alias {
    name                   = aws_lb.entrada.dns_name
    zone_id                = aws_lb.entrada.zone_id
    evaluate_target_health = false
  }
}
