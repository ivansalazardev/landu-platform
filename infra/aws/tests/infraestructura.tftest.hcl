# Se prueba contra un AWS simulado: ni necesita cuenta ni crea nada.
mock_provider "aws" {
  mock_data "aws_availability_zones" {
    defaults = { names = ["zona-a", "zona-b", "zona-c"] }
  }

  mock_data "aws_caller_identity" {
    defaults = { account_id = "123456789012" }
  }

  mock_resource "aws_lb" {
    defaults = {
      arn        = "arn:aws:elasticloadbalancing:eu-south-2:123456789012:loadbalancer/app/prueba/1"
      arn_suffix = "app/prueba/1"
    }
  }

  mock_resource "aws_lb_listener" {
    defaults = { arn = "arn:aws:elasticloadbalancing:eu-south-2:123456789012:listener/app/prueba/1/2" }
  }

  mock_resource "aws_lb_target_group" {
    defaults = { arn = "arn:aws:elasticloadbalancing:eu-south-2:123456789012:targetgroup/prueba/3" }
  }

  mock_resource "aws_acm_certificate" {
    defaults = {
      arn = "arn:aws:acm:eu-south-2:123456789012:certificate/prueba"
      domain_validation_options = [
        { domain_name = "ejemplo.es", resource_record_name = "_a.ejemplo.es", resource_record_type = "CNAME", resource_record_value = "a.aws" },
        { domain_name = "api.ejemplo.es", resource_record_name = "_b.api.ejemplo.es", resource_record_type = "CNAME", resource_record_value = "b.aws" },
      ]
    }
  }

  mock_resource "aws_acm_certificate_validation" {
    defaults = { certificate_arn = "arn:aws:acm:eu-south-2:123456789012:certificate/prueba" }
  }

  mock_resource "aws_iam_role" {
    defaults = { arn = "arn:aws:iam::123456789012:role/prueba" }
  }

  mock_resource "aws_sns_topic" {
    defaults = { arn = "arn:aws:sns:eu-south-2:123456789012:alertas" }
  }

  mock_resource "aws_ecs_task_definition" {
    defaults = { arn = "arn:aws:ecs:eu-south-2:123456789012:task-definition/prueba:1" }
  }

  mock_resource "aws_ecs_cluster" {
    defaults = { arn = "arn:aws:ecs:eu-south-2:123456789012:cluster/plataformas" }
  }
}

variables {
  correo_alertas = "alertas@ejemplo.es"
  landu = {
    dominio     = "ejemplo.es"
    dominio_api = "api.ejemplo.es"
    version     = "abc1234"
  }
}

run "sin_version_no_arranca_nada" {
  command = apply

  variables {
    landu = { dominio = "ejemplo.es", dominio_api = "api.ejemplo.es" }
  }

  assert {
    condition     = alltrue([for s in module.landu.revision.servicios : s.desired_count == 0])
    error_message = "Sin imágenes no puede haber copias en marcha."
  }
}

run "la_base_de_datos_no_se_ve_desde_fuera" {
  command = apply

  assert {
    condition     = !module.landu.revision.bd.publicly_accessible && module.landu.revision.bd.storage_encrypted
    error_message = "La base de datos tiene que ser privada y estar cifrada."
  }

  assert {
    condition     = module.landu.revision.bd.deletion_protection && module.landu.revision.bd.backup_retention_period >= 7
    error_message = "La base de datos necesita copias y protección contra borrado."
  }

  assert {
    condition     = keys(module.landu.revision.entrada_bd) == ["api"]
    error_message = "Solo el servicio puede entrar en la base de datos, no la web."
  }

  assert {
    condition     = alltrue([for r in module.landu.revision.entrada_bd : r.cidr_ipv4 == null])
    error_message = "A la base de datos se entra por grupo de seguridad, nunca por dirección."
  }
}

run "a_los_contenedores_solo_llega_el_balanceador" {
  command = apply

  assert {
    condition = alltrue([
      for r in module.landu.revision.entrada_servicios :
      r.cidr_ipv4 == null && r.referenced_security_group_id == module.compartido.balanceador_sg
    ])
    error_message = "Los contenedores tienen IP pública: no puede abrirlos nadie más que el balanceador."
  }
}

run "cada_servicio_recibe_solo_sus_secretos" {
  command = apply

  assert {
    condition     = length(module.landu.revision.secretos.web) == 0
    error_message = "La web no usa ningún secreto."
  }

  assert {
    condition     = keys(module.landu.revision.secretos.api) == ["DATABASE_URL", "PANEL_CLAVE"]
    error_message = "Sin correo configurado, el servicio no pide SMTP_URL o no arrancaría."
  }
}

run "cada_direccion_se_valida_y_apunta_al_balanceador" {
  command = apply

  assert {
    condition     = module.compartido.registros.validacion == { "ejemplo.es" = "_a.ejemplo.es", "api.ejemplo.es" = "_b.api.ejemplo.es" }
    error_message = "Cada dirección necesita su propio registro de validación."
  }

  assert {
    condition     = toset(module.compartido.registros.direcciones) == toset(["ejemplo.es", "api.ejemplo.es"])
    error_message = "Falta alguna dirección por apuntar."
  }
}

run "los_archivos_se_conservan_y_solo_los_ve_el_servicio" {
  command = apply

  assert {
    condition     = keys(module.landu.revision.archivos) == ["api"] && module.landu.revision.archivos["api"].encrypted
    error_message = "El disco de archivos es del servicio y tiene que estar cifrado."
  }

  assert {
    condition     = module.landu.revision.copias_archivos["api"].backup_policy[0].status == "ENABLED"
    error_message = "Los archivos necesitan copias, igual que la base de datos."
  }

  assert {
    condition     = alltrue([for r in module.landu.revision.entrada_archivos : r.cidr_ipv4 == null])
    error_message = "Al disco se entra por grupo de seguridad, nunca por dirección."
  }

  assert {
    condition = (
      jsondecode(module.landu.revision.tareas["api"].container_definitions)[0].mountPoints[0].containerPath == "/archivos" &&
      length(jsondecode(module.landu.revision.tareas["web"].container_definitions)[0].mountPoints) == 0
    )
    error_message = "El disco va montado en /archivos, solo en el servicio."
  }
}

run "con_correo_pide_su_clave" {
  command = apply

  variables {
    landu = {
      dominio     = "ejemplo.es"
      dominio_api = "api.ejemplo.es"
      version     = "abc1234"
      correo      = { de = "avisos@ejemplo.es", para = "equipo@ejemplo.es" }
    }
  }

  assert {
    condition     = contains(keys(module.landu.revision.secretos.api), "SMTP_URL")
    error_message = "Con correo hace falta SMTP_URL."
  }
}

run "sin_asistente_el_programa_no_puede_pedir_nada_a_aws" {
  command = apply

  assert {
    condition     = length(module.landu.revision.permisos) == 0
    error_message = "Sin audios, el servicio no necesita credenciales de AWS."
  }
}

run "los_audios_solo_se_mandan_a_la_region_elegida" {
  command = apply

  variables {
    landu = {
      dominio     = "ejemplo.es"
      dominio_api = "api.ejemplo.es"
      version     = "abc1234"
      asistente   = { region_voz = "eu-central-1" }
    }
  }

  assert {
    condition = jsondecode(module.landu.revision.permisos["api"].policy).Statement == [{
      Effect    = "Allow"
      Action    = "transcribe:TranscribeAudio"
      Resource  = "*"
      Condition = { StringEquals = { "aws:RequestedRegion" = "eu-central-1" } }
    }]
    error_message = "El servicio solo puede transcribir, y solo en esa región."
  }

  assert {
    condition     = keys(module.landu.revision.permisos) == ["api"] && contains(keys(module.landu.revision.secretos.api), "ANTHROPIC_API_KEY")
    error_message = "Los audios necesitan también la clave del asistente, y nada en la web."
  }
}

run "el_correo_del_dominio_se_conserva" {
  command = apply

  variables {
    landu = {
      dominio     = "ejemplo.es"
      dominio_api = "api.ejemplo.es"
      registros = [
        { nombre = "", tipo = "MX", valores = ["0 mx1.correo.example", "0 mx2.correo.example"] },
        { nombre = "firma._domainkey", tipo = "TXT", valores = [join("", [for i in range(400) : "a"])] },
      ]
    }
  }

  assert {
    condition = module.compartido.registros.propios["landu MX "] == {
      nombre  = "ejemplo.es"
      valores = toset(["0 mx1.correo.example", "0 mx2.correo.example"])
    }
    error_message = "Los servidores de correo van en el propio dominio."
  }

  assert {
    condition = (
      module.compartido.registros.propios["landu TXT firma._domainkey"].nombre == "firma._domainkey.ejemplo.es" &&
      [for t in split("\"\"", one(module.compartido.registros.propios["landu TXT firma._domainkey"].valores)) : length(t)] == [255, 145]
    )
    error_message = "La firma del correo se parte en trozos de 255 letras como mucho, sin perder ninguna."
  }
}

run "ningun_permiso_pasa_del_limite" {
  command = apply

  variables {
    landu = {
      dominio     = "ejemplo.es"
      dominio_api = "api.ejemplo.es"
      asistente   = { region_voz = "eu-central-1" }
    }
  }

  assert {
    condition = alltrue([
      for r in module.landu.revision.roles :
      r.path == "/plataformas/" && r.permissions_boundary == "arn:aws:iam::123456789012:policy/plataformas-limite"
    ])
    error_message = "acceso.yml solo deja crear permisos con ese límite y en esa ruta."
  }
}

run "el_antivirus_corre_junto_al_servicio_y_nadie_mas_llega" {
  command = apply

  assert {
    condition = [
      for c in jsondecode(module.landu.revision.tareas["api"].container_definitions) : [c.name, c.essential]
    ] == [["api", true], ["antivirus", false]]
    error_message = "El antivirus va en la tarea del servicio, y si se cae no lo tira."
  }

  assert {
    condition     = length(jsondecode(module.landu.revision.tareas["web"].container_definitions)) == 1
    error_message = "La web no lleva antivirus."
  }

  assert {
    condition     = [for n, r in module.landu.revision.entrada_servicios : r.to_port if n == "api"] == [4000]
    error_message = "Desde fuera de la tarea solo se abre el puerto del servicio, no el del antivirus."
  }

  assert {
    condition = (
      tonumber(module.landu.revision.tareas["api"].memory) -
      jsondecode(module.landu.revision.tareas["api"].container_definitions)[1].memory >= 2048
    )
    error_message = "Al servicio le tienen que quedar 2 GB después del antivirus."
  }

  assert {
    condition     = toset(keys(module.landu.revision.alertas_de_texto)) == toset(["antivirus-viejo", "archivo-sin-revisar"])
    error_message = "Hay que enterarse si el antivirus se queda viejo o no puede revisar algo."
  }
}
