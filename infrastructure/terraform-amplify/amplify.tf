# AWS Amplify Hosting — Next.js SSR (WEB_COMPUTE). Scales to zero, pay-per-request,
# free *.amplifyapp.com HTTPS domain. This is the only always-reachable compute;
# there is no ALB and no always-on container.

locals {
  # Public site URL: custom domain if given, otherwise the free Amplify domain.
  site_url = var.domain_name != "" ? "https://${var.domain_name}" : "https://${var.amplify_branch}.${aws_amplify_app.main.default_domain}"

  database_url = "postgresql://pyar:${random_password.db.result}@${aws_rds_cluster.aurora.endpoint}:5432/pyar?schema=public&sslmode=require"

  media_base_url = var.domain_name != "" ? "https://cdn.${var.domain_name}" : "https://${aws_cloudfront_distribution.media.domain_name}"
}

# ---------- Runtime role for the SSR compute (SES, S3, CloudFront invalidations) ----------
data "aws_iam_policy_document" "amplify_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["amplify.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "amplify" {
  name               = "${local.name}-amplify-compute"
  assume_role_policy = data.aws_iam_policy_document.amplify_assume.json
}

resource "aws_iam_role_policy" "amplify" {
  role = aws_iam_role.amplify.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      { Effect = "Allow", Action = ["ses:SendEmail", "ses:SendRawEmail"], Resource = "*" },
      {
        Effect   = "Allow",
        Action   = ["s3:PutObject", "s3:DeleteObject", "s3:GetObject"],
        Resource = ["${aws_s3_bucket.media.arn}/*"]
      },
      { Effect = "Allow", Action = ["cloudfront:CreateInvalidation"], Resource = "*" },
      {
        Effect   = "Allow",
        Action   = ["secretsmanager:GetSecretValue"],
        Resource = [aws_secretsmanager_secret.db.arn]
      },
    ]
  })
}

resource "aws_amplify_app" "main" {
  name       = "${local.name}-web"
  platform   = "WEB_COMPUTE"
  repository = var.github_repository != "" ? var.github_repository : null
  # access_token is only accepted alongside a repository.
  access_token         = var.github_access_token != "" ? var.github_access_token : null
  iam_service_role_arn = aws_iam_role.amplify.arn

  # Monorepo: the Next.js app lives in apps/web.
  build_spec = <<-YAML
    version: 1
    applications:
      - appRoot: apps/web
        frontend:
          phases:
            preBuild:
              commands:
                - npm ci
                - npx prisma generate
            build:
              commands:
                - npm run build
          artifacts:
            baseDirectory: .next
            files:
              - '**/*'
          cache:
            paths:
              - node_modules/**/*
              - .next/cache/**/*
  YAML

  # App-wide environment. Non-sensitive values are inline; secrets are placeholders
  # you replace in the Amplify console (or wire to Secrets Manager) before go-live.
  environment_variables = {
    NODE_ENV                = "production"
    NEXT_TELEMETRY_DISABLED = "1"
    AMPLIFY_MONOREPO_APP_ROOT = "apps/web"
    AMPLIFY_DIFF_DEPLOY     = "false"

    NEXT_PUBLIC_SITE_NAME = "Pyar — The Ethnic Label"
    # NEXT_PUBLIC_SITE_URL / NEXTAUTH_URL are set on the branch — they depend on
    # the app's own default_domain, which would cycle if set here.

    DATABASE_URL = local.database_url
    DIRECT_URL   = local.database_url

    S3_BUCKET          = aws_s3_bucket.media.id
    S3_PUBLIC_BASE_URL = local.media_base_url

    # --- Fill these before production (left as placeholders so builds succeed) ---
    NEXTAUTH_SECRET     = "REPLACE_ME_openssl_rand_base64_32"
    CASHFREE_APP_ID     = "REPLACE_ME"
    CASHFREE_SECRET_KEY = "REPLACE_ME"
    SHIPROCKET_EMAIL    = "REPLACE_ME"
    SHIPROCKET_PASSWORD = "REPLACE_ME"
    EMAIL_FROM          = "no-reply@example.com"
    # REDIS_URL intentionally unset — the app uses its in-memory fallback.
  }

  lifecycle {
    ignore_changes = [
      # Secrets are managed in the console after creation; don't let TF revert them.
      environment_variables["NEXTAUTH_SECRET"],
      environment_variables["CASHFREE_APP_ID"],
      environment_variables["CASHFREE_SECRET_KEY"],
      environment_variables["SHIPROCKET_EMAIL"],
      environment_variables["SHIPROCKET_PASSWORD"],
      environment_variables["EMAIL_FROM"],
      access_token,
    ]
  }
}

resource "aws_amplify_branch" "main" {
  app_id            = aws_amplify_app.main.id
  branch_name       = var.amplify_branch
  framework         = "Next.js - SSR"
  stage             = "PRODUCTION"
  enable_auto_build = true

  environment_variables = {
    NEXT_PUBLIC_SITE_URL = local.site_url
    NEXTAUTH_URL         = local.site_url
  }
}

# Optional: attach the custom domain (root + www) when domain_name is set.
resource "aws_amplify_domain_association" "main" {
  count       = var.domain_name != "" ? 1 : 0
  app_id      = aws_amplify_app.main.id
  domain_name = var.domain_name

  sub_domain {
    branch_name = aws_amplify_branch.main.branch_name
    prefix      = ""
  }
  sub_domain {
    branch_name = aws_amplify_branch.main.branch_name
    prefix      = "www"
  }
}

output "amplify_app_id" { value = aws_amplify_app.main.id }

output "site_url" {
  description = "Live URL once the branch has built (free Amplify domain unless a custom domain is set)."
  value       = local.site_url
}
