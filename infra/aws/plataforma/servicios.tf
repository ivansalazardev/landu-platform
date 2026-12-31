resource "aws_ecr_repository" "imagen" {
  for_each = var.servicios

  name                 = "${var.nombre}/${each.key}"
  image_tag_mutability = "IMMUTABLE"

  image_scanning_configuration {
    scan_on_push = true
  }
}

# Copia propia de la imagen de otros: si Docker Hub falla o pone límites, el servicio arranca igual.
resource "aws_ecr_repository" "auxiliar" {
  for_each = { for nombre, s in var.servicios : nombre => s.auxiliar if s.auxiliar != null }

  name                 = "${var.nombre}/${each.value.nombre}"
  image_tag_mutability = "IMMUTABLE"
}

resource "aws_ecr_lifecycle_policy" "imagen" {
  for_each = var.servicios

  repository = aws_ecr_repository.imagen[each.key].name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Se guardan las 20 ultimas para poder volver atras"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 20 }
      action       = { type = "expire" }
    }]
  })
}

resource "aws_cloudwatch_log_group" "servicio" {
  for_each = var.servicios

  name              = "/${var.nombre}/${each.key}"
  retention_in_days = 30
}

resource "aws_security_group" "servicio" {
  for_each = var.servicios

  name        = "${var.nombre}-${each.key}"
  description = "Contenedores de ${var.nombre} ${each.key}"
  vpc_id      = var.compartido.vpc_id
}

resource "aws_vpc_security_group_ingress_rule" "desde_balanceador" {
  for_each = var.servicios

  security_group_id            = aws_security_group.servicio[each.key].id
  referenced_security_group_id = var.compartido.balanceador_sg
  ip_protocol                  = "tcp"
  from_port                    = each.value.puerto
  to_port                      = each.value.puerto
}

resource "aws_vpc_security_group_egress_rule" "salida" {
  for_each = var.servicios

  security_group_id = aws_security_group.servicio[each.key].id
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "-1"
}

resource "aws_lb_target_group" "servicio" {
  for_each = var.servicios

  name        = "${var.nombre}-${each.key}"
  port        = each.value.puerto
  protocol    = "HTTP"
  target_type = "ip"
  vpc_id      = var.compartido.vpc_id
  # Al publicar, lo que se está enviando a la versión anterior tiene este tiempo para acabar.
  deregistration_delay = each.value.archivos == null ? 30 : 300

  health_check {
    path = each.value.salud
  }
}

resource "aws_lb_listener_rule" "servicio" {
  for_each = var.servicios

  listener_arn = var.compartido.escucha_https_arn
  priority     = var.prioridad + index(sort(keys(var.servicios)), each.key)

  condition {
    host_header {
      values = [each.value.dominio]
    }
  }

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.servicio[each.key].arn
  }
}

locals {
  # Cada servicio recibe solo los secretos que declara.
  secretos = {
    for nombre, s in var.servicios : nombre => merge(
      { for clave in s.secretos : clave => aws_secretsmanager_secret.otro[clave].arn },
      s.base_de_datos ? { DATABASE_URL = aws_secretsmanager_secret.bd.arn } : {},
    )
  }
}

# Con este permiso AWS descarga la imagen y entrega los secretos. El programa no lo recibe.
resource "aws_iam_role" "arranque" {
  for_each = var.servicios

  name                 = "${var.nombre}-${each.key}-arranque"
  path                 = "/plataformas/"
  permissions_boundary = var.compartido.limite_permisos_arn
  assume_role_policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect    = "Allow"
      Action    = "sts:AssumeRole"
      Principal = { Service = "ecs-tasks.amazonaws.com" }
    }]
  })
}

resource "aws_iam_role_policy_attachment" "arranque" {
  for_each = var.servicios

  role       = aws_iam_role.arranque[each.key].name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

resource "aws_iam_role_policy" "secretos" {
  for_each = { for nombre, s in var.servicios : nombre => s if s.base_de_datos || length(s.secretos) > 0 }

  name = "secretos"
  role = aws_iam_role.arranque[each.key].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "secretsmanager:GetSecretValue"
      Resource = values(local.secretos[each.key])
    }]
  })
}

# Con este llama a AWS el propio programa. Solo existe si declara `permisos`.
resource "aws_iam_role" "programa" {
  for_each = { for nombre, s in var.servicios : nombre => s if length(s.permisos) > 0 }

  name                 = "${var.nombre}-${each.key}-programa"
  path                 = "/plataformas/"
  permissions_boundary = var.compartido.limite_permisos_arn
  assume_role_policy   = aws_iam_role.arranque[each.key].assume_role_policy
}

resource "aws_iam_role_policy" "programa" {
  for_each = aws_iam_role.programa

  name = "permisos"
  role = each.value.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [for p in var.servicios[each.key].permisos : {
      Effect    = "Allow"
      Action    = p.accion
      Resource  = "*"
      Condition = { StringEquals = { "aws:RequestedRegion" = p.region } }
    }]
  })
}

resource "aws_ecs_task_definition" "servicio" {
  for_each = var.servicios

  family                   = "${var.nombre}-${each.key}"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = each.value.cpu
  memory                   = each.value.memoria
  execution_role_arn       = aws_iam_role.arranque[each.key].arn
  task_role_arn            = try(aws_iam_role.programa[each.key].arn, null)

  runtime_platform {
    cpu_architecture        = "ARM64"
    operating_system_family = "LINUX"
  }

  dynamic "volume" {
    for_each = each.value.archivos == null ? [] : [1]

    content {
      name = "archivos"

      efs_volume_configuration {
        file_system_id     = aws_efs_file_system.archivos[each.key].id
        transit_encryption = "ENABLED"

        authorization_config {
          access_point_id = aws_efs_access_point.archivos[each.key].id
        }
      }
    }
  }

  container_definitions = jsonencode(concat([{
    name         = each.key
    image        = "${aws_ecr_repository.imagen[each.key].repository_url}:${coalesce(var.version_, "pendiente")}"
    essential    = true
    portMappings = [{ containerPort = each.value.puerto }]
    mountPoints  = each.value.archivos == null ? [] : [{ sourceVolume = "archivos", containerPath = each.value.archivos }]
    environment  = [for clave, valor in each.value.variables : { name = clave, value = valor }]
    secrets      = [for clave, arn in local.secretos[each.key] : { name = clave, valueFrom = arn }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.servicio[each.key].name
        awslogs-region        = var.region
        awslogs-stream-prefix = "app"
      }
    }
    }], each.value.auxiliar == null ? [] : [{
    name          = each.value.auxiliar.nombre
    image         = "${aws_ecr_repository.auxiliar[each.key].repository_url}:${each.value.auxiliar.version}"
    essential     = false
    memory        = each.value.auxiliar.memoria
    restartPolicy = { enabled = true }
    environment   = [for clave, valor in each.value.auxiliar.variables : { name = clave, value = valor }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.servicio[each.key].name
        awslogs-region        = var.region
        awslogs-stream-prefix = each.value.auxiliar.nombre
      }
    }
  }]))
}

# Una sola copia de cada uno: el límite de intentos se lleva en memoria. Al publicar, la nueva tiene que
# responder antes de retirar la anterior; si no lo hace, se vuelve sola a la anterior.
resource "aws_ecs_service" "servicio" {
  for_each = var.servicios

  name            = "${var.nombre}-${each.key}"
  cluster         = var.compartido.cluster_arn
  task_definition = aws_ecs_task_definition.servicio[each.key].arn
  desired_count   = var.version_ == null ? 0 : 1
  launch_type     = "FARGATE"

  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200
  health_check_grace_period_seconds  = 120
  wait_for_steady_state              = true

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  network_configuration {
    subnets          = var.compartido.subredes_publicas
    security_groups  = [aws_security_group.servicio[each.key].id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.servicio[each.key].arn
    container_name   = each.key
    container_port   = each.value.puerto
  }

  depends_on = [aws_lb_listener_rule.servicio, aws_iam_role_policy.secretos, aws_efs_mount_target.archivos]
}
