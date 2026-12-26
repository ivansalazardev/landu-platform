output "dns" {
  description = "Registros que hay que crear en el dominio."
  value = {
    validacion_certificado = module.compartido.validacion_certificados
    destino_de_la_web      = module.compartido.balanceador_dns
  }
}

output "imagenes_landu" {
  description = "Dónde se suben las imágenes."
  value       = module.landu.repositorios
}
