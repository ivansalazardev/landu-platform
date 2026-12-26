output "repositorios" {
  value = { for nombre, repo in aws_ecr_repository.imagen : nombre => repo.repository_url }
}

output "revision" {
  description = "Lo que comprueban las pruebas."
  value = {
    bd                = aws_db_instance.bd
    entrada_bd        = aws_vpc_security_group_ingress_rule.bd
    entrada_servicios = aws_vpc_security_group_ingress_rule.desde_balanceador
    servicios         = aws_ecs_service.servicio
    secretos          = local.secretos
  }
  sensitive = true
}
