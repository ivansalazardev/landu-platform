output "servidores_de_nombres" {
  description = "Se ponen en la empresa donde se compró cada dominio."
  value       = module.compartido.servidores_de_nombres
}

output "imagenes_landu" {
  description = "Dónde se suben las imágenes."
  value       = module.landu.repositorios
}
