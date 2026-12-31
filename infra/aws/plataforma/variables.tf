variable "nombre" {
  type = string
}

variable "prioridad" {
  description = "Orden de sus reglas en el balanceador. Distinta en cada plataforma, de 100 en 100."
  type        = number
}

variable "region" {
  type = string
}

variable "compartido" {
  description = "Salidas del módulo compartido."
  type = object({
    vpc_id             = string
    subredes_publicas  = list(string)
    subredes_privadas  = list(string)
    grupo_subredes_bd  = string
    cluster_arn        = string
    escucha_https_arn  = string
    balanceador_sg     = string
    balanceador_sufijo = string
    alertas_arn        = string
    # Lo máximo que puede llegar a hacer cualquier permiso de aquí. Lo crea acceso.yml.
    limite_permisos_arn = string
  })
}

variable "version_" {
  description = "Etiqueta de las imágenes. Sin ella no arranca nada."
  type        = string
  default     = null
}

variable "servicios" {
  type = map(object({
    dominio       = string
    puerto        = number
    salud         = string
    cpu           = optional(number, 512)
    memoria       = optional(number, 1024)
    variables     = optional(map(string), {})
    secretos      = optional(list(string), [])
    base_de_datos = optional(bool, false)
    # Lo que el programa puede pedir a AWS, y en qué región. Sin nada, no recibe credenciales.
    permisos = optional(list(object({ accion = string, region = string })), [])
    # Carpeta que se conserva al cambiar de versión. Como mucho, un servicio por plataforma.
    archivos = optional(string)
    # Otro programa que corre a su lado y solo él puede usar. Si se cae, vuelve a arrancar sin tirar el servicio.
    auxiliar = optional(object({
      nombre    = string
      version   = string
      memoria   = number
      variables = optional(map(string), {})
    }))
    # Textos de sus registros que mandan una alerta.
    avisar_si_escribe = optional(map(string), {})
  }))
}

variable "secretos_generados" {
  description = "Claves que se inventan solas y no se ven en ningún sitio salvo en AWS."
  type        = list(string)
  default     = []
}

variable "secretos_a_mano" {
  description = "Claves cuyo valor se escribe en la consola de AWS."
  type        = list(string)
  default     = []
}

variable "tamano_bd" {
  type    = string
  default = "db.t4g.micro"
}
