# AWS simulado: comprueba lo que se pide, no que AWS lo acepte.
mock_provider "aws" {
  mock_data "aws_caller_identity" {
    defaults = { account_id = "123456789012" }
  }
  mock_resource "aws_lightsail_static_ip" {
    defaults = { ip_address = "192.0.2.10" }
  }
}

mock_provider "aws" {
  alias = "global"
  mock_resource "aws_sns_topic" {
    defaults = { arn = "arn:aws:sns:us-east-1:123456789012:plataformas-avisos" }
  }
}

override_resource {
  target = module.plataforma["landu"].aws_route53_health_check.viva
  values = { id = "comprobacion" }
}

variables {
  correo_alertas = "alertas@ejemplo.es"
  plataformas = {
    landu = { dominio_api = "api.ejemplo.es" }
  }
}

run "montaje" {
  # El módulo no enseña sus recursos: se miran desde dentro.
  module {
    source = "./plataforma"
  }
  providers = {
    aws        = aws
    aws.global = aws.global
  }
  variables {
    nombre      = "landu"
    maquina     = "landu"
    cuenta      = "123456789012"
    dominio_api = "api.ejemplo.es"
    tamano      = "small_3_0"
    avisos      = "arn:aws:sns:us-east-1:123456789012:plataformas-avisos"
  }

  assert {
    condition     = toset([for p in aws_lightsail_instance_public_ports.web.port_info : p.from_port if contains(coalesce(p.cidrs, []), "0.0.0.0/0")]) == toset([80, 443])
    error_message = "Desde internet solo se llega a la web."
  }
  assert {
    condition     = one(aws_lightsail_instance.maquina.add_on).type == "AutoSnapshot" && one(aws_lightsail_instance.maquina.add_on).status == "Enabled"
    error_message = "La máquina entera se copia cada noche."
  }
  assert {
    condition     = strcontains(aws_lightsail_instance.maquina.user_data, "s3://landu-copias-123456789012")
    error_message = "La máquina sabe en qué cubo deja las copias."
  }
  assert {
    condition     = aws_lightsail_bucket_resource_access.maquina.bucket_name == aws_lightsail_bucket.copias.name && aws_lightsail_bucket_resource_access.maquina.resource_name == "landu"
    error_message = "La máquina entra en su cubo sin claves."
  }
  assert {
    condition     = aws_route53_health_check.viva.ip_address == "192.0.2.10" && aws_route53_health_check.viva.resource_path == "/vigilancia"
    error_message = "Se vigila la máquina desde fuera."
  }
  assert {
    condition     = aws_cloudwatch_metric_alarm.caida.treat_missing_data == "breaching" && length(aws_cloudwatch_metric_alarm.caida.alarm_actions) == 1
    error_message = "Una caída avisa, también si dejan de llegar datos."
  }
}

run "varias_plataformas" {
  variables {
    plataformas = {
      landu = { dominio_api = "api.ejemplo.es" }
      otra  = { dominio_api = "api.otra.example", tamano = "medium_3_0" }
    }
  }
  assert {
    condition     = toset(keys(output.direcciones)) == toset(["landu", "otra"])
    error_message = "Cada plataforma tiene su máquina."
  }
  assert {
    condition     = aws_budgets_budget.mes.cost_types[0].include_credit == false
    error_message = "El aviso de gasto no cuenta los créditos."
  }
}

run "nombre_no_valido" {
  command = plan
  variables {
    plataformas = { "Con Espacios" = { dominio_api = "api.ejemplo.es" } }
  }
  expect_failures = [var.plataformas]
}
