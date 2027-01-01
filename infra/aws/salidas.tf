output "direcciones" {
  description = "La IP de cada plataforma: va en los registros A de su dominio, de www y de la dirección del servicio."
  value       = { for k, p in module.plataforma : k => p.ip }
}
