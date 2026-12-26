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
  description = "Direcciones de cada plataforma. Cada una tiene su certificado."
  type        = map(list(string))
}
