module "compartido" {
  source = "./compartido"

  region             = var.region
  correo_alertas     = var.correo_alertas
  limite_mensual_usd = var.limite_mensual_usd

  dominios = {
    landu = {
      zona        = var.landu.dominio
      direcciones = [var.landu.dominio, var.landu.dominio_api]
      registros   = var.landu.registros
    }
  }
}

locals {
  region_voz = try(var.landu.asistente.region_voz, null)
}

# Otra plataforma es otro bloque como este, con su propio nombre, prioridad y dominios arriba.
module "landu" {
  source = "./plataforma"

  nombre     = "landu"
  prioridad  = 100
  region     = var.region
  compartido = module.compartido
  version_   = var.landu.version

  servicios = {
    web = {
      dominio = var.landu.dominio
      puerto  = 3100
      salud   = "/"
    }
    api = {
      dominio = var.landu.dominio_api
      puerto  = 4000
      salud   = "/health"
      variables = merge(
        {
          CORS_ORIGIN = "https://${var.landu.dominio}"
          IP_HEADER   = "x-forwarded-for"
          # Lee cada día las licitaciones publicadas.
          LICITACIONES_CARGA = "true"
          SERVICIO_URL       = "https://${var.landu.dominio_api}"
          ARCHIVOS_DIR       = "/archivos"
        },
        var.landu.correo == null ? {} : {
          AVISOS_DE   = var.landu.correo.de
          AVISOS_PARA = var.landu.correo.para
        },
        local.region_voz == null ? {} : { VOZ_REGION = local.region_voz },
      )
      secretos = concat(
        ["PANEL_CLAVE"],
        var.landu.correo == null ? [] : ["SMTP_URL"],
        var.landu.asistente == null ? [] : ["ANTHROPIC_API_KEY"],
      )
      permisos = local.region_voz == null ? [] : [
        { accion = "transcribe:TranscribeAudio", region = local.region_voz },
      ]
      # Lee los documentos que adjuntan los clientes en procesos aparte.
      memoria       = 2048
      base_de_datos = true
      archivos      = "/archivos"
    }
  }

  secretos_generados = ["PANEL_CLAVE"]
  secretos_a_mano    = ["SMTP_URL", "ANTHROPIC_API_KEY"]
}
