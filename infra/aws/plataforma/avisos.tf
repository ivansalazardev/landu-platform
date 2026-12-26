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
