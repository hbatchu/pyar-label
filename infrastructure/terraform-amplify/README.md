# Pyar — scale-to-zero AWS deployment (Amplify Hosting)

A cost-optimized, **pay-only-for-traffic** alternative to the ECS/Fargate stack in
`../terraform`. Nothing here is applied automatically — it is prepared for review.

## What it provisions

| Concern | Resource | Idle cost |
|---|---|---|
| Web (Next.js SSR) | AWS Amplify Hosting (`WEB_COMPUTE`) | ~$0 — pay per request + GB-hour; free tier covers low traffic |
| HTTPS + CDN | Amplify's built-in CloudFront + free `*.amplifyapp.com` cert | included |
| Database | Aurora Serverless v2 PostgreSQL, **min 0 ACU (auto-pause)** | ~$0 when idle; per-second only while querying |
| Media | S3 + CloudFront (`*.cloudfront.net`) | pennies |
| Secrets | Secrets Manager (DB password) | ~$0.40/secret/mo |
| Budget alarm | AWS Budgets (optional) | free |

No NAT gateway, no ALB, no always-on container, no managed Redis. Estimated idle
cost ≈ **$1–3/month** (mostly the Secrets Manager secret + minimal S3); you pay more
only as real traffic and DB activity arrive.

## Tradeoffs (accepted for this profile)

- **DB reachability.** Amplify's SSR runtime is AWS-managed and cannot join this VPC,
  so Aurora is `publicly_accessible` with **TLS enforced** (`rds.force_ssl=1`) and a
  32-char random password in Secrets Manager. Port 5432's security group is open to
  the internet because Amplify has no fixed egress IPs. To harden later, switch to the
  OpenNext/Lambda-in-VPC option and replace the SG rule with a compute-SG reference.
- **Rate limiting / ShipRocket token cache** run in-memory (per instance) because there
  is no Redis. Fine for a small store; set `REDIS_URL` (e.g. Upstash free tier) for
  shared, strict limits.
- **Cold starts.** After the DB auto-pauses, the first request wakes it (a few seconds).

## Review it (no spend)

```bash
cd infrastructure/terraform-amplify
terraform init          # downloads providers; local state
terraform validate
terraform plan          # read-only AWS calls; creates nothing
```

## Deploy it (when ready — this spends money)

1. Create a GitHub repo and push this codebase (the app needs a Git source for Amplify
   SSR builds). Create a GitHub token with `admin:repo_hook`.
2. Put non-defaults in `terraform.tfvars`:
   ```hcl
   github_repository   = "https://github.com/<you>/pyar-label"
   github_access_token = "<token>"      # or pass via TF_VAR_github_access_token
   budget_alert_emails = ["you@example.com"]
   # domain_name       = "pyarethniclabel.in"   # optional; omit to use the free Amplify URL
   ```
3. (Recommended) move state to S3: add a `backend "s3"` block to `versions.tf` and
   `terraform init -migrate-state`.
4. `terraform apply`.
5. In the Amplify console (or via env vars), replace the `REPLACE_ME` secrets
   (`NEXTAUTH_SECRET`, Cashfree, ShipRocket, `EMAIL_FROM`). Then trigger a build.
6. First build runs `prisma generate` + `next build`. After it goes live, run
   `prisma db push` against the Aurora endpoint once to create the schema
   (from a machine that can reach the DB, with `DATABASE_URL` from the TF output).
7. Verify SES is out of sandbox (or verify the sender identity) before emails send.
