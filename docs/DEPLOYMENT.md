# Deployment Guide

## Pre-requisites

- AWS account + IAM user with Admin for first bootstrap
- Terraform ≥ 1.6, AWS CLI v2, Docker
- Domain in Route 53 (or external DNS you can CNAME)
- Cashfree merchant account (production credentials)
- ShipRocket account + pickup location configured
- Google Cloud project with OAuth 2.0 client (web)
- An SES-verified domain and email
- A GitHub repo with Actions enabled

## One-time bootstrap

### 1. Terraform state backend
Create (manually, once) an S3 bucket + DynamoDB table for state:
```bash
aws s3api create-bucket --bucket pyar-terraform-state --region ap-south-1 \
  --create-bucket-configuration LocationConstraint=ap-south-1
aws dynamodb create-table --table-name pyar-terraform-lock \
  --billing-mode PAY_PER_REQUEST \
  --attribute-definitions AttributeName=LockID,AttributeType=S \
  --key-schema AttributeName=LockID,KeyType=HASH \
  --region ap-south-1
```

### 2. Provision the stack
```bash
cd infrastructure/terraform
cp prod.tfvars.example prod.tfvars   # edit domain + budgets
terraform init
terraform plan   -var-file=prod.tfvars
terraform apply  -var-file=prod.tfvars
```

Terraform will:
1. Create the VPC, subnets, security groups.
2. Provision Aurora PG Serverless v2 + RDS Proxy.
3. Provision ElastiCache Serverless Redis.
4. Create the ECR repository.
5. Create ACM certs — **you must add the DNS validation records to your DNS provider** before `apply` finishes.
6. Create the ALB + target group.
7. Create the ECS cluster + task definition (no running service yet — first image comes from GHA).
8. Create the S3 media bucket + CloudFront distribution + its ACM.
9. Set up SES domain identity — add the DKIM + verification records to DNS.
10. Create Secrets Manager entries (empty — fill in step 3).

### 3. Fill the secrets
```bash
# App env JSON (put everything NextAuth, Cashfree, ShipRocket, MSG91, etc.)
aws secretsmanager put-secret-value --secret-id pyar-prod/app-env \
  --secret-string file://secrets.prod.json
```
`secrets.prod.json` shape:
```json
{
  "NEXTAUTH_SECRET": "openssl rand -base64 32",
  "GOOGLE_CLIENT_ID": "…",
  "GOOGLE_CLIENT_SECRET": "…",
  "CASHFREE_ENV": "PROD",
  "CASHFREE_APP_ID": "…",
  "CASHFREE_SECRET_KEY": "…",
  "CASHFREE_WEBHOOK_SECRET": "…",
  "SHIPROCKET_EMAIL": "…",
  "SHIPROCKET_PASSWORD": "…",
  "SHIPROCKET_CHANNEL_ID": "…",
  "SHIPROCKET_WEBHOOK_TOKEN": "openssl rand -hex 32",
  "MSG91_AUTH_KEY": "…",
  "MSG91_OTP_TEMPLATE_ID": "…",
  "SES_FROM_EMAIL": "Pyar <no-reply@pyarethniclabel.in>",
  "SES_SUPPORT_EMAIL": "support@pyarethniclabel.in",
  "SENTRY_DSN": "…",
  "ADMIN_SEED_EMAIL": "admin@pyarethniclabel.in",
  "ADMIN_SEED_PASSWORD": "…"
}
```

### 4. DNS records
Point these at the Terraform outputs:
- `pyarethniclabel.in`     → ALIAS → `alb_dns_name`
- `www.pyarethniclabel.in` → ALIAS → `alb_dns_name`
- `cdn.pyarethniclabel.in` → ALIAS → `media_cdn_domain`

### 5. GitHub Actions OIDC role
Create the IAM role GHA assumes (OIDC trust to `token.actions.githubusercontent.com`) with ECR push + ECS update + Secrets read + RDS migration perms. Save its ARN as repo secret `AWS_GHA_DEPLOY_ROLE_ARN`. Also set `PROD_DIRECT_URL` for migrations (Aurora cluster endpoint + user/password from Secrets).

### 6. First deploy
```bash
git push origin main
```
GitHub Actions will:
1. Lint + typecheck.
2. Build the Docker image (ARM64, multi-stage).
3. Push to ECR.
4. Run `prisma migrate deploy`.
5. `ecs update-service --force-new-deployment` and wait for stability.

### 7. Seed catalogue
From any machine with `DATABASE_URL` set to the Aurora Proxy:
```bash
cd apps/web && npm run prisma:seed
```
Or use the admin UI at `https://pyarethniclabel.in/admin`.

## Webhook configuration

### Cashfree
- Dashboard → Developers → Webhooks
- URL: `https://pyarethniclabel.in/api/webhooks/cashfree`
- Events: `PAYMENT_SUCCESS_WEBHOOK`, `PAYMENT_FAILED_WEBHOOK`, `PAYMENT_USER_DROPPED_WEBHOOK`, `REFUND_STATUS_WEBHOOK`
- Secret: same value as `CASHFREE_WEBHOOK_SECRET` in Secrets Manager

### ShipRocket
- Dashboard → Settings → Webhooks
- URL: `https://pyarethniclabel.in/api/webhooks/shiprocket`
- Header: `x-api-key: <SHIPROCKET_WEBHOOK_TOKEN>`

## Rolling deploys & rollback

- `aws ecs update-service --force-new-deployment` with two parallel tasks + health-check gating makes rollouts safe.
- Rollback: `aws ecs update-service --task-definition <previous-arn>`.
- Database: **never** `migrate reset` in prod; write additive migrations, roll forward.

## Local development

```bash
cp .env.example apps/web/.env.local   # fill test keys
docker compose up --build             # Postgres + Redis + Next.js
# in another terminal
cd apps/web
npx prisma migrate dev
npm run prisma:seed
```
Visit `http://localhost:3000`; admin at `http://localhost:3000/admin` with the seeded credentials.
