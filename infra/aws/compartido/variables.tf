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
  }))
}
