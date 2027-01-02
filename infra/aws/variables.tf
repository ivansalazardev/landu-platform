variable "plataformas" {
  description = "Cada plataforma, con su propia máquina. La clave es su nombre corto."
  type = map(object({
    dominio_api = string
    # t4g.small (2 GB), t4g.medium (4 GB, lo mínimo con archivos) o t4g.large (8 GB).
    tamano = optional(string, "t4g.small")
    # Desde el que salen los correos, por Amazon SES. Vacío: no se prepara.
    dominio_correo = optional(string, "")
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
  default     = 35
}
