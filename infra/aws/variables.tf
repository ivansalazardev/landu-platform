variable "plataformas" {
  description = "Cada plataforma, con su propia máquina. La clave es su nombre corto."
  type = map(object({
    dominio_api = string
    # Tamaño en Lightsail: small_3_0 (2 GB), medium_3_0 (4 GB), large_3_0 (8 GB).
    tamano = optional(string, "small_3_0")
    # Nombre de la máquina, si no es el de la plataforma. Cambia al crecer: ver README.md.
    maquina = optional(string)
  }))

  validation {
    condition     = alltrue([for k, _ in var.plataformas : can(regex("^[a-z][a-z0-9]{1,19}$", k))])
    error_message = "El nombre de cada plataforma: de 2 a 20 letras minúsculas o números, empezando por letra."
  }
}

variable "correo_alertas" {
  description = "Quién recibe los avisos de caída y de gasto."
  type        = string
  sensitive   = true
}

variable "gasto_maximo_usd" {
  description = "Gasto al mes, en dólares, a partir del cual se avisa. No corta nada."
  type        = number
  default     = 30
}
