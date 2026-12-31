variable "region" {
  description = "Región de AWS. España hay que activarla antes en la cuenta."
  type        = string
  default     = "eu-south-2"
}

variable "correo_alertas" {
  description = "Quién recibe las alertas de coste y de caídas."
  type        = string
}

variable "limite_mensual_usd" {
  description = "Avisa cuando el gasto previsto del mes se acerca a esta cifra. No corta nada."
  type        = number
  default     = 250
}

variable "landu" {
  description = "Direcciones, versión publicada y correo de Landu."
  type = object({
    dominio     = string
    dominio_api = string
    # Los que ya tiene el dominio, sobre todo los del correo. Si falta alguno, deja de funcionar al mover el dominio.
    registros = optional(list(object({ nombre = string, tipo = string, valores = list(string) })), [])
    # Etiqueta de las imágenes. Sin ella se crea todo, pero no arranca nada.
    version = optional(string)
    # Hasta que se rellene el secreto SMTP_URL, dejarlo vacío.
    correo = optional(object({ de = string, para = string }))
    # Tiene coste por uso. Antes hay que rellenar el secreto ANTHROPIC_API_KEY. Para que admita audios,
    # `region_voz`; antes, activar la exclusión que explica README.md.
    asistente = optional(object({ region_voz = optional(string) }))
  })
}
