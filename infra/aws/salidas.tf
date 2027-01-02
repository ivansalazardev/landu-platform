output "direcciones" {
  description = "La IP de cada plataforma: va en los registros A de su dominio, de www y de la dirección del servicio."
  value       = { for k, p in module.plataforma : k => p.ip }
}

output "registros_correo" {
  description = "Lo que hay que añadir en el dominio para enviar correos. No sustituye a ningún registro que ya esté."
  value       = { for k, p in module.plataforma : k => p.registros_correo }
}
