output "vpc_id" {
  value = aws_vpc.red.id
}

output "subredes_publicas" {
  value = aws_subnet.publica[*].id
}

output "subredes_privadas" {
  value = aws_subnet.privada[*].id
}

output "grupo_subredes_bd" {
  value = aws_db_subnet_group.privada.name
}

output "cluster_arn" {
  value = aws_ecs_cluster.plataformas.arn
}

output "escucha_https_arn" {
  value = aws_lb_listener.https.arn
}

output "balanceador_sg" {
  value = aws_security_group.balanceador.id
}

output "balanceador_sufijo" {
  value = aws_lb.entrada.arn_suffix
}

output "alertas_arn" {
  value = aws_sns_topic.alertas.arn
}

output "servidores_de_nombres" {
  value = { for nombre, zona in aws_route53_zone.plataforma : nombre => zona.name_servers }
}

output "limite_permisos_arn" {
  value = "arn:aws:iam::${data.aws_caller_identity.cuenta.account_id}:policy/plataformas-limite"
}

output "registros" {
  description = "Lo que comprueban las pruebas."
  value = {
    validacion  = { for direccion, r in aws_route53_record.validacion : direccion => r.name }
    direcciones = [for r in aws_route53_record.direccion : r.name]
    propios     = { for clave, r in aws_route53_record.propio : clave => { nombre = r.name, valores = r.records } }
  }
}
