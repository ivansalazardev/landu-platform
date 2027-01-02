# Dos cubos, privados y cifrados. En los dos, lo que se borra o se sustituye se puede recuperar durante unos días, y la
# máquina no puede impedirlo: no tiene permiso para borrar versiones.
locals {
  cubos = {
    # La base de datos cada hora, y las entregas de cada publicación.
    copias = { nombre = local.cubo_copias, dias = 7 }
    # Lo que adjuntan los clientes. Pasados 30 días de borrarlo, desaparece del todo.
    archivos = { nombre = local.cubo_archivos, dias = 30 }
  }
}

resource "aws_s3_bucket" "cubo" {
  for_each = local.cubos
  bucket   = each.value.nombre

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_public_access_block" "cubo" {
  for_each                = local.cubos
  bucket                  = aws_s3_bucket.cubo[each.key].id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "cubo" {
  for_each = local.cubos
  bucket   = aws_s3_bucket.cubo[each.key].id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_versioning" "cubo" {
  for_each = local.cubos
  bucket   = aws_s3_bucket.cubo[each.key].id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_policy" "cubo" {
  for_each = local.cubos
  bucket   = aws_s3_bucket.cubo[each.key].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Sid       = "SoloCifradoEnLaRed"
      Effect    = "Deny"
      Principal = "*"
      Action    = "s3:*"
      Resource  = ["arn:aws:s3:::${each.value.nombre}", "arn:aws:s3:::${each.value.nombre}/*"]
      Condition = { Bool = { "aws:SecureTransport" = "false" } }
    }]
  })
  depends_on = [aws_s3_bucket_public_access_block.cubo]
}

resource "aws_s3_bucket_lifecycle_configuration" "cubo" {
  for_each = local.cubos
  bucket   = aws_s3_bucket.cubo[each.key].id

  rule {
    id     = "borrado-de-verdad"
    status = "Enabled"
    filter {}

    noncurrent_version_expiration {
      noncurrent_days = each.value.dias
    }
    expiration {
      expired_object_delete_marker = true
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 2
    }
  }

  # Las copias llevan datos personales: no se guardan más de un mes. Sin esto, la del día 31 duraría dos.
  # Las entregas solo sirven un momento.
  dynamic "rule" {
    for_each = each.key == "copias" ? { aparte = 31, dias = 31, entregas = 1 } : {}
    content {
      id     = rule.key
      status = "Enabled"
      filter {
        prefix = "${rule.key}/"
      }
      expiration {
        days = rule.value
      }
    }
  }

  depends_on = [aws_s3_bucket_versioning.cubo]
}
