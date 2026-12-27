locals {
  con_archivos = { for nombre, s in var.servicios : nombre => s if s.archivos != null }

  # Uno por servicio con archivos y zona: el contenedor puede arrancar en cualquiera de las dos.
  puntos_montaje = merge([
    for nombre in keys(local.con_archivos) : {
      for i in [0, 1] : "${nombre}-${i + 1}" => { servicio = nombre, subred = var.compartido.subredes_privadas[i] }
    }
  ]...)
}

resource "aws_efs_file_system" "archivos" {
  for_each = local.con_archivos

  encrypted = true
  tags      = { Name = "${var.nombre}-${each.key}" }

  # Lo que lleva un mes sin abrirse pasa a un almacenamiento mucho más barato y vuelve al abrirse.
  lifecycle_policy {
    transition_to_ia = "AFTER_30_DAYS"
  }

  lifecycle_policy {
    transition_to_primary_storage_class = "AFTER_1_ACCESS"
  }

  lifecycle {
    prevent_destroy = true
  }
}

# Una copia al día, guardada 35 días.
resource "aws_efs_backup_policy" "archivos" {
  for_each = local.con_archivos

  file_system_id = aws_efs_file_system.archivos[each.key].id

  backup_policy {
    status = "ENABLED"
  }
}

resource "aws_security_group" "archivos" {
  for_each = local.con_archivos

  name        = "${var.nombre}-${each.key}-archivos"
  description = "Disco de archivos de ${var.nombre} ${each.key}"
  vpc_id      = var.compartido.vpc_id
}

resource "aws_vpc_security_group_ingress_rule" "archivos" {
  for_each = local.con_archivos

  security_group_id            = aws_security_group.archivos[each.key].id
  referenced_security_group_id = aws_security_group.servicio[each.key].id
  ip_protocol                  = "tcp"
  from_port                    = 2049
  to_port                      = 2049
}

resource "aws_efs_mount_target" "archivos" {
  for_each = local.puntos_montaje

  file_system_id  = aws_efs_file_system.archivos[each.value.servicio].id
  subnet_id       = each.value.subred
  security_groups = [aws_security_group.archivos[each.value.servicio].id]
}

# El programa corre como el usuario node (1000) de la imagen, y solo ve esta carpeta.
resource "aws_efs_access_point" "archivos" {
  for_each = local.con_archivos

  file_system_id = aws_efs_file_system.archivos[each.key].id

  posix_user {
    uid = 1000
    gid = 1000
  }

  root_directory {
    path = "/archivos"

    creation_info {
      owner_uid   = 1000
      owner_gid   = 1000
      permissions = "0700"
    }
  }
}
