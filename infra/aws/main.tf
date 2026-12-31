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
          # En la misma tarea: nadie más llega a él, que no tiene clave ni cifrado.
          ANTIVIRUS_URL = "tcp://127.0.0.1:3310"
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
      # De la memoria, 3 GB son del antivirus.
      cpu           = 1024
      memoria       = 5120
      base_de_datos = true
      archivos      = "/archivos"
      auxiliar = {
        nombre  = "antivirus"
        version = "1.5"
        memoria = 3072
        # Las mismas que en infra/producto/compose.yml. Sin ellas rechaza los vídeos grandes y deja pasar lo que no
        # puede abrir.
        variables = {
          CLAMD_CONF_StreamMaxLength          = "301M"
          CLAMD_CONF_MaxFileSize              = "301M"
          CLAMD_CONF_MaxScanTime              = "240000"
          CLAMD_CONF_AlertExceedsMax          = "yes"
          CLAMD_CONF_AlertEncrypted           = "yes"
          CLAMD_CONF_ConcurrentDatabaseReload = "no"
          CLAMD_CONF_MaxThreads               = "4"
        }
      }
      avisar_si_escribe = {
        antivirus-viejo     = "El antivirus lleva"
        archivo-sin-revisar = "No se ha podido revisar un archivo"
      }
    }
  }

  secretos_generados = ["PANEL_CLAVE"]
  secretos_a_mano    = ["SMTP_URL", "ANTHROPIC_API_KEY"]
}
