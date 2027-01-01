data "aws_caller_identity" "esta" {}

module "plataforma" {
  source   = "./plataforma"
  for_each = var.plataformas
  providers = {
    aws        = aws
    aws.global = aws.global
  }

  nombre      = each.key
  cuenta      = data.aws_caller_identity.esta.account_id
  dominio_api = each.value.dominio_api
  tamano      = each.value.tamano
  maquina     = coalesce(each.value.maquina, each.key)
  avisos      = aws_sns_topic.avisos.arn
}

resource "aws_sns_topic" "avisos" {
  provider = aws.global
  name     = "plataformas-avisos"
}

resource "aws_sns_topic_subscription" "correo" {
  provider  = aws.global
  topic_arn = aws_sns_topic.avisos.arn
  protocol  = "email"
  endpoint  = var.correo_alertas
}

resource "aws_budgets_budget" "mes" {
  name         = "plataformas"
  budget_type  = "COST"
  limit_amount = var.gasto_maximo_usd
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  # Sin esto, mientras haya créditos el gasto sale a cero y no avisa de nada.
  cost_types {
    include_credit = false
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.correo_alertas]
  }
}
