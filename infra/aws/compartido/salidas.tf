output "vpc_id" {
  value = aws_vpc.red.id
}

output "subredes_publicas" {
  value = aws_subnet.publica[*].id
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

output "balanceador_dns" {
  value = aws_lb.entrada.dns_name
}

output "alertas_arn" {
  value = aws_sns_topic.alertas.arn
}

output "validacion_certificados" {
  value = {
    for nombre, certificado in aws_acm_certificate.plataforma : nombre => [
      for r in certificado.domain_validation_options : {
        nombre = r.resource_record_name
        tipo   = r.resource_record_type
        valor  = r.resource_record_value
      }
    ]
  }
}
