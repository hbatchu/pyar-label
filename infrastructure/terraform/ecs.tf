# ECS Fargate (Spot) behind an ALB. Autoscales on CPU.
# Spot ≈ 70% cheaper than on-demand; tolerate occasional interruption via graceful shutdown.

resource "aws_ecr_repository" "web" {
  name                 = "${local.name}-web"
  image_tag_mutability = "MUTABLE"
  image_scanning_configuration { scan_on_push = true }
  lifecycle_policy_arn = null
}

resource "aws_ecr_lifecycle_policy" "web" {
  repository = aws_ecr_repository.web.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep last 10 images"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 10 }
      action       = { type = "expire" }
    }]
  })
}

resource "aws_ecs_cluster" "main" {
  name = "${local.name}-cluster"
  setting { name = "containerInsights", value = "enabled" }
}

resource "aws_ecs_cluster_capacity_providers" "main" {
  cluster_name       = aws_ecs_cluster.main.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]

  default_capacity_provider_strategy {
    capacity_provider = var.use_fargate_spot ? "FARGATE_SPOT" : "FARGATE"
    weight            = 100
  }
}

# ---------- IAM ----------
data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "task_exec" {
  name               = "${local.name}-task-exec"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}
resource "aws_iam_role_policy_attachment" "exec_managed" {
  role       = aws_iam_role.task_exec.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}
resource "aws_iam_role_policy" "exec_secrets" {
  role = aws_iam_role.task_exec.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect = "Allow"
      Action = ["secretsmanager:GetSecretValue", "ssm:GetParameters"]
      Resource = [aws_secretsmanager_secret.db.arn, aws_secretsmanager_secret.app.arn]
    }]
  })
}

resource "aws_iam_role" "task" {
  name               = "${local.name}-task"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy" "task_app" {
  role = aws_iam_role.task.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["ses:SendEmail", "ses:SendRawEmail"], Resource = "*" },
      {
        Effect   = "Allow",
        Action   = ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"],
        Resource = ["${aws_s3_bucket.media.arn}/*"]
      },
      { Effect = "Allow", Action = ["cloudfront:CreateInvalidation"], Resource = "*" }
    ]
  })
}

# ---------- App secret bundle (non-db env vars) ----------
resource "aws_secretsmanager_secret" "app" {
  name                    = "${local.name}/app-env"
  recovery_window_in_days = 7
}

# ---------- Logs ----------
resource "aws_cloudwatch_log_group" "web" {
  name              = "/ecs/${local.name}-web"
  retention_in_days = 14
}

# ---------- Task definition ----------
resource "aws_ecs_task_definition" "web" {
  family                   = "${local.name}-web"
  cpu                      = var.fargate_cpu
  memory                   = var.fargate_memory
  network_mode             = "awsvpc"
  requires_compatibilities = ["FARGATE"]
  execution_role_arn       = aws_iam_role.task_exec.arn
  task_role_arn            = aws_iam_role.task.arn
  runtime_platform { operating_system_family = "LINUX", cpu_architecture = "ARM64" }

  container_definitions = jsonencode([{
    name      = "web"
    image     = var.container_image != "" ? var.container_image : "${aws_ecr_repository.web.repository_url}:latest"
    essential = true
    portMappings = [{ containerPort = 3000, protocol = "tcp" }]
    environment = [
      { name = "NODE_ENV",              value = "production" },
      { name = "NEXT_PUBLIC_SITE_URL",  value = "https://${var.domain_name}" },
      { name = "NEXT_PUBLIC_SITE_NAME", value = "Pyar — The Ethnic Label" },
      { name = "AWS_REGION",            value = var.aws_region },
      { name = "S3_BUCKET",             value = aws_s3_bucket.media.id },
      { name = "S3_PUBLIC_BASE_URL",    value = "https://${var.subdomain_cdn}.${var.domain_name}" },
      { name = "REDIS_URL",             value = "rediss://${aws_elasticache_serverless_cache.redis.endpoint[0].address}:6379" },
      { name = "DATABASE_URL",          value = "postgresql://pyar@${aws_db_proxy.aurora.endpoint}:5432/pyar?schema=public&sslmode=require" },
      { name = "DIRECT_URL",            value = "postgresql://pyar@${aws_rds_cluster.aurora.endpoint}:5432/pyar?schema=public&sslmode=require" },
    ]
    secrets = [
      { name = "PGPASSWORD",          valueFrom = aws_secretsmanager_secret.db.arn },
      { name = "APP_ENV_JSON",        valueFrom = aws_secretsmanager_secret.app.arn },
    ]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.web.name
        awslogs-region        = var.aws_region
        awslogs-stream-prefix = "web"
      }
    }
    healthCheck = {
      command     = ["CMD-SHELL", "wget -qO- http://127.0.0.1:3000/api/health || exit 1"]
      interval    = 30
      timeout     = 5
      retries     = 3
      startPeriod = 30
    }
  }])
}

# ---------- Service ----------
resource "aws_ecs_service" "web" {
  name            = "${local.name}-web"
  cluster         = aws_ecs_cluster.main.id
  task_definition = aws_ecs_task_definition.web.arn
  desired_count   = var.fargate_min_tasks
  launch_type     = null

  capacity_provider_strategy {
    capacity_provider = var.use_fargate_spot ? "FARGATE_SPOT" : "FARGATE"
    weight            = 100
  }

  network_configuration {
    subnets          = [for s in aws_subnet.private : s.id]
    security_groups  = [aws_security_group.ecs.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.web.arn
    container_name   = "web"
    container_port   = 3000
  }

  deployment_controller { type = "ECS" }

  lifecycle { ignore_changes = [desired_count] } # autoscaler owns it
  depends_on = [aws_lb_listener.https]
}

# ---------- Autoscaling (CPU-based) ----------
resource "aws_appautoscaling_target" "web" {
  service_namespace  = "ecs"
  resource_id        = "service/${aws_ecs_cluster.main.name}/${aws_ecs_service.web.name}"
  scalable_dimension = "ecs:service:DesiredCount"
  min_capacity       = var.fargate_min_tasks
  max_capacity       = var.fargate_max_tasks
}

resource "aws_appautoscaling_policy" "cpu" {
  name               = "${local.name}-cpu-target"
  policy_type        = "TargetTrackingScaling"
  service_namespace  = aws_appautoscaling_target.web.service_namespace
  resource_id        = aws_appautoscaling_target.web.resource_id
  scalable_dimension = aws_appautoscaling_target.web.scalable_dimension

  target_tracking_scaling_policy_configuration {
    target_value       = 60
    predefined_metric_specification { predefined_metric_type = "ECSServiceAverageCPUUtilization" }
    scale_in_cooldown  = 300
    scale_out_cooldown = 60
  }
}
