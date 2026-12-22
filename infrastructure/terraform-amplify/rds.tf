# Aurora Serverless v2 (PostgreSQL) with a 0-ACU floor → auto-pauses when idle,
# so the database bills ~₹0 at rest and per-second only while serving queries.
# Publicly accessible + TLS-enforced so the AWS-managed Amplify runtime can reach it.

resource "random_password" "db" {
  length  = 32
  special = false
}

resource "aws_secretsmanager_secret" "db" {
  name                    = "${local.name}/amp/db-password"
  recovery_window_in_days = 7
}

resource "aws_secretsmanager_secret_version" "db" {
  secret_id     = aws_secretsmanager_secret.db.id
  secret_string = random_password.db.result
}

resource "aws_db_subnet_group" "main" {
  name       = "${local.name}-amp-db-subnet"
  subnet_ids = [for s in aws_subnet.public : s.id]
}

# Force every connection to use TLS.
resource "aws_rds_cluster_parameter_group" "pg" {
  name   = "${local.name}-amp-pg15"
  family = "aurora-postgresql15"

  parameter {
    name  = "rds.force_ssl"
    value = "1"
  }
}

resource "aws_rds_cluster" "aurora" {
  cluster_identifier              = "${local.name}-amp-aurora"
  engine                          = "aurora-postgresql"
  engine_mode                     = "provisioned"
  engine_version                  = "15.20" # 15.7+ required for min_capacity = 0
  database_name                   = "pyar"
  master_username                 = "pyar"
  master_password                 = random_password.db.result
  db_subnet_group_name            = aws_db_subnet_group.main.name
  vpc_security_group_ids          = [aws_security_group.db.id]
  db_cluster_parameter_group_name = aws_rds_cluster_parameter_group.pg.name
  backup_retention_period         = 7
  preferred_backup_window         = "18:00-19:00"
  storage_encrypted               = true
  deletion_protection             = var.environment == "prod"
  skip_final_snapshot             = var.environment != "prod"
  final_snapshot_identifier       = var.environment == "prod" ? "${local.name}-amp-final" : null
  apply_immediately               = true

  serverlessv2_scaling_configuration {
    min_capacity             = var.aurora_min_capacity
    max_capacity             = var.aurora_max_capacity
    seconds_until_auto_pause = var.aurora_min_capacity == 0 ? var.aurora_seconds_until_auto_pause : null
  }

  lifecycle { ignore_changes = [master_password] }
}

resource "aws_rds_cluster_instance" "aurora" {
  cluster_identifier  = aws_rds_cluster.aurora.id
  instance_class      = "db.serverless"
  engine              = aws_rds_cluster.aurora.engine
  engine_version      = aws_rds_cluster.aurora.engine_version
  publicly_accessible = true
}

output "db_endpoint" {
  description = "Aurora writer endpoint (host for DATABASE_URL)."
  value       = aws_rds_cluster.aurora.endpoint
}

output "db_secret_arn" {
  description = "Secrets Manager ARN holding the DB master password."
  value       = aws_secretsmanager_secret.db.arn
}
