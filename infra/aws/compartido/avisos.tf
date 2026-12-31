data "aws_caller_identity" "cuenta" {}

resource "aws_ecs_cluster" "plataformas" {
  name = "plataformas"
}

resource "aws_sns_topic" "alertas" {
  name = "alertas"
}

resource "aws_sns_topic_subscription" "correo" {
  topic_arn = aws_sns_topic.alertas.arn
  protocol  = "email"
  endpoint  = var.correo_alertas
}

resource "aws_budgets_budget" "mensual" {
  name         = "gasto-mensual"
  budget_type  = "COST"
  limit_amount = tostring(var.limite_mensual_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    notification_type          = "FORECASTED"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    subscriber_email_addresses = [var.correo_alertas]
  }
}
