# AWS simulado: comprueba lo que se pide, no que AWS lo acepte.
mock_provider "aws" {
  mock_data "aws_caller_identity" {
    defaults = { account_id = "123456789012" }
  }
  mock_resource "aws_eip" {
    defaults = { public_ip = "192.0.2.10" }
  }
  mock_resource "aws_iam_role" {
    defaults = { arn = "arn:aws:iam::123456789012:role/plataformas/papel" }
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
    cuenta      = "123456789012"
    dominio_api = "api.ejemplo.es"
    tamano      = "t4g.small"
    avisos      = "arn:aws:sns:us-east-1:123456789012:plataformas-avisos"

    dominio_correo = "ejemplo.es"
  }

  assert {
    condition = toset(jsondecode(aws_iam_role_policy.correo[0].policy).Statement[0].Action) == toset(["ses:SendEmail", "ses:SendRawEmail"]) && alltrue([
      for r in jsondecode(aws_iam_role_policy.correo[0].policy).Statement[0].Resource : !strcontains(r, "*")
    ])
    error_message = "El servicio solo envía correos, y solo desde su dominio."
  }
  assert {
    condition     = alltrue([for r in output.registros_correo : !can(regex("^(MX|TXT) ejemplo.es ", r))]) && length(output.registros_correo) >= 3
    error_message = "Los registros del correo no pisan el MX ni el SPF del buzón."
  }

  assert {
    condition     = toset([for r in aws_vpc_security_group_ingress_rule.web : r.from_port]) == toset([80, 443])
    error_message = "Desde internet solo se llega a la web."
  }
  assert {
    condition     = aws_instance.maquina.root_block_device[0].encrypted && !aws_instance.maquina.root_block_device[0].delete_on_termination && aws_instance.maquina.disable_api_termination
    error_message = "El disco va cifrado y no se borra con la máquina."
  }
  assert {
    condition     = aws_instance.maquina.metadata_options[0].http_tokens == "required" && aws_instance.maquina.metadata_options[0].http_put_response_hop_limit == 1
    error_message = "Los contenedores no llegan a los permisos de la máquina."
  }
  assert {
    condition     = aws_instance.maquina.credit_specification[0].cpu_credits == "standard"
    error_message = "El trabajo de más no cuesta dinero."
  }
  assert {
    condition     = strcontains(aws_instance.maquina.user_data, "s3://plataformas-landu-copias-123456789012")
    error_message = "La máquina sabe en qué cubo deja las copias."
  }
  assert {
    condition = alltrue([for k in ["copias", "archivos"] :
      aws_s3_bucket_public_access_block.cubo[k].block_public_acls && aws_s3_bucket_public_access_block.cubo[k].block_public_policy &&
      aws_s3_bucket_public_access_block.cubo[k].ignore_public_acls && aws_s3_bucket_public_access_block.cubo[k].restrict_public_buckets &&
      aws_s3_bucket_versioning.cubo[k].versioning_configuration[0].status == "Enabled" &&
      one(aws_s3_bucket_server_side_encryption_configuration.cubo[k].rule).apply_server_side_encryption_by_default[0].sse_algorithm == "AES256"
    ])
    error_message = "Los dos cubos son privados, van cifrados y guardan lo borrado."
  }
  assert {
    condition     = aws_s3_bucket_lifecycle_configuration.cubo["archivos"].rule[0].noncurrent_version_expiration[0].noncurrent_days == 30 && length(aws_s3_bucket_lifecycle_configuration.cubo["archivos"].rule) == 1
    error_message = "Un archivo borrado desaparece a los 30 días, y los demás no caducan."
  }
  assert {
    condition = alltrue([for p in ["aparte", "dias"] :
      one([for r in aws_s3_bucket_lifecycle_configuration.cubo["copias"].rule : r.expiration[0].days if r.id == p]) == 31
    ])
    error_message = "Las copias de cada día y las hechas aparte no pasan de un mes."
  }
  assert {
    condition = toset(jsondecode(aws_iam_role_policy.archivos.policy).Statement[0].Action) == toset(["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]) && (
    jsondecode(aws_iam_role_policy.archivos.policy).Statement[0].Resource == "arn:aws:s3:::plataformas-landu-archivos-123456789012/*")
    error_message = "El servicio solo pone, lee y quita archivos, y solo en su cubo."
  }
  assert {
    condition     = !strcontains(aws_iam_role_policy.maquina.policy, "s3:Delete") && !strcontains(aws_iam_role_policy.maquina.policy, "-archivos-")
    error_message = "La máquina no puede borrar copias ni leer archivos de clientes directamente."
  }
  assert {
    condition     = aws_iam_role.maquina.permissions_boundary == "arn:aws:iam::123456789012:policy/plataformas-limite" && aws_iam_role.archivos.permissions_boundary == aws_iam_role.maquina.permissions_boundary
    error_message = "Los dos papeles llevan el tope."
  }
  assert {
    condition     = aws_dlm_lifecycle_policy.noche.policy_details[0].schedule[0].retain_rule[0].count == 7 && aws_dlm_lifecycle_policy.noche.policy_details[0].target_tags["Name"] == aws_instance.maquina.volume_tags["Name"]
    error_message = "El disco se copia cada noche."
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
      otra  = { dominio_api = "api.otra.example", tamano = "t4g.medium" }
    }
  }
  assert {
    condition     = toset(keys(output.direcciones)) == toset(["landu", "otra"])
    error_message = "Cada plataforma tiene su máquina."
  }
  assert {
    condition     = output.registros_correo == { landu = [], otra = [] }
    error_message = "Sin dominio de correo no se prepara el envío."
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
