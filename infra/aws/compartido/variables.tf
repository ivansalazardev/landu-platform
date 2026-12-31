variable "region" {
  type = string
}

variable "correo_alertas" {
  type = string
}

variable "limite_mensual_usd" {
  type = number
}

variable "dominios" {
  description = "Dominio de cada plataforma y las direcciones que usa. Cada una tiene su certificado."
  type = map(object({
    zona        = string
    direcciones = list(string)
    # Los que ya tenía el dominio, sobre todo los del correo. El nombre va sin el dominio; vacío, el propio dominio.
    registros = optional(list(object({ nombre = string, tipo = string, valores = list(string) })), [])
  }))
}
