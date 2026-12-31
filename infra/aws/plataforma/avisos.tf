resource "aws_cloudwatch_metric_alarm" "caido" {
  for_each = var.version_ == null ? {} : var.servicios

  alarm_name          = "${var.nombre}-${each.key}-caido"
  namespace           = "AWS/ApplicationELB"
  metric_name         = "HealthyHostCount"
  statistic           = "Minimum"
  comparison_operator = "LessThanThreshold"
  threshold           = 1
  period              = 60
  evaluation_periods  = 3
  treat_missing_data  = "breaching"
  alarm_actions       = [var.compartido.alertas_arn]
  ok_actions          = [var.compartido.alertas_arn]

  dimensions = {
    LoadBalancer = var.compartido.balanceador_sufijo
    TargetGroup  = aws_lb_target_group.servicio[each.key].arn_suffix
  }
}

resource "aws_cloudwatch_metric_alarm" "disco" {
  alarm_name          = "${var.nombre}-bd-disco"
  namespace           = "AWS/RDS"
  metric_name         = "FreeStorageSpace"
  statistic           = "Minimum"
  comparison_operator = "LessThanThreshold"
  threshold           = 2 * 1024 * 1024 * 1024
  period              = 300
  evaluation_periods  = 3
  alarm_actions       = [var.compartido.alertas_arn]

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.bd.identifier
  }
}

locals {
  textos = merge([
    for nombre, s in var.servicios : {
      for clave, texto in s.avisar_si_escribe : clave => { servicio = nombre, texto = texto }
    }
  ]...)
}

resource "aws_cloudwatch_log_metric_filter" "texto" {
  for_each = local.textos

  name           = "${var.nombre}-${each.key}"
  log_group_name = aws_cloudwatch_log_group.servicio[each.value.servicio].name
  pattern        = "\"${each.value.texto}\""

  metric_transformation {
    name      = each.key
    namespace = "plataformas/${var.nombre}"
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "texto" {
  for_each = local.textos

  alarm_name          = "${var.nombre}-${each.key}"
  namespace           = "plataformas/${var.nombre}"
  metric_name         = aws_cloudwatch_log_metric_filter.texto[each.key].metric_transformation[0].name
  statistic           = "Sum"
  comparison_operator = "GreaterThanThreshold"
  threshold           = 0
  period              = 300
  evaluation_periods  = 1
  treat_missing_data  = "notBreaching"
  alarm_actions       = [var.compartido.alertas_arn]
}
