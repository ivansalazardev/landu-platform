output "repositorios" {
  value = merge(
    { for nombre, repo in aws_ecr_repository.imagen : nombre => repo.repository_url },
    { for nombre, repo in aws_ecr_repository.auxiliar : var.servicios[nombre].auxiliar.nombre => repo.repository_url },
  )
}

output "revision" {
  description = "Lo que comprueban las pruebas."
  value = {
    bd                = aws_db_instance.bd
    entrada_bd        = aws_vpc_security_group_ingress_rule.bd
    entrada_servicios = aws_vpc_security_group_ingress_rule.desde_balanceador
    servicios         = aws_ecs_service.servicio
    secretos          = local.secretos
    archivos          = aws_efs_file_system.archivos
    copias_archivos   = aws_efs_backup_policy.archivos
    entrada_archivos  = aws_vpc_security_group_ingress_rule.archivos
    permisos          = aws_iam_role_policy.programa
    roles             = merge(aws_iam_role.arranque, aws_iam_role.programa)
    alertas_de_texto  = aws_cloudwatch_metric_alarm.texto
    tareas            = aws_ecs_task_definition.servicio
  }
  sensitive = true
}
