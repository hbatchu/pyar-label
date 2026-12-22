# Pyar — The Ethnic Label

A production-grade e-commerce platform for a premium Indian ethnic wear label. Built for SEO, speed, and cost-efficient scale on AWS.

## Stack at a glance

| Layer              | Choice                                                   | Why                                                       |
| ------------------ | -------------------------------------------------------- | --------------------------------------------------------- |
| Web framework      | Next.js 14 (App Router, RSC, SSR + ISR)                  | SEO, fast first paint, one language end-to-end            |
| Language           | TypeScript (strict)                                      | Type safety across API + UI                               |
| Styling            | Tailwind CSS + brand tokens                              | Design system in code, tiny CSS bundle                    |
| Database           | PostgreSQL (Aurora Serverless v2) + Prisma               | Relational integrity for orders, auto-scales to 0.5 ACU   |
| Cache / sessions   | Redis (ElastiCache Serverless) or Upstash                | Carts, rate-limits, OTP store                             |
| Auth               | NextAuth.js (Credentials + Google OAuth + Email OTP)     | Battle-tested, flexible                                   |
| Payments           | Cashfree Payment Gateway (Orders API + webhooks)         | India-first, UPI, cards, wallets, netbanking              |
| Shipping           | ShipRocket API (rates, AWB, tracking, return)            | Pan-India courier aggregation                             |
| Email              | AWS SES (transactional) + React Email templates          | 62k free/mo from EC2, cheapest at scale                   |
| Storage / media    | S3 + CloudFront + on-the-fly image optimization          | Signed uploads, global CDN, free egress to CloudFront     |
| Search             | PostgreSQL full-text (phase 1) → OpenSearch (phase 2)    | Start cheap, upgrade when catalogue grows                 |
| Admin              | Custom in-app `/admin` with RBAC                         | Inventory, orders, shipping, customers, reports           |
| Infra as code      | Terraform                                                | Reproducible, multi-env                                   |
| Compute            | ECS Fargate Spot (prod) / Lightsail (dev)                | Auto-scales, pay-per-second, Spot = ~70% cheaper          |
| CI/CD              | GitHub Actions → ECR → ECS blue/green                    | Rolling deploys, rollbacks                                |
| Observability      | CloudWatch + Sentry                                      | Logs, metrics, error tracking                             |

## Repository layout

```
pyar-label/
├── apps/web/                    Next.js application (shop + admin + API)
│   ├── src/app/                 App Router: (shop), (auth), (admin), api
│   ├── src/components/          UI, shop, admin, layout components
│   ├── src/lib/                 db, auth, cashfree, shiprocket, email, seo
│   ├── prisma/schema.prisma     Full e-commerce schema
│   └── public/                  Static assets, logo
├── infrastructure/
│   ├── terraform/               VPC, RDS, ECS, CloudFront, SES, Secrets
│   └── docker/                  Production Dockerfile
├── .github/workflows/           CI/CD pipelines
├── docs/
│   ├── ARCHITECTURE.md          System diagram, data flow
│   ├── DEPLOYMENT.md            Step-by-step deploy guide
│   ├── AWS-COST-OPTIMIZATION.md Cost-tier playbook (₹ figures)
│   ├── SETUP.md                 Local development
│   └── SEO.md                   Sitemap, schema.org, metadata
└── scripts/                     Seed data, backup, migration helpers
```

## Quick start (local)

```bash
cd apps/web
cp ../../.env.example .env.local
# Fill in DATABASE_URL, NEXTAUTH_SECRET, Google OAuth, Cashfree test keys, etc.

npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
# http://localhost:3000
# Admin:  http://localhost:3000/admin  (login with seeded admin@pyar.in / seeded password)
```

Docker-based local stack (Postgres + Redis + Next.js):

```bash
docker compose up --build
```

## Deploy to AWS

See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). TL;DR:

```bash
cd infrastructure/terraform
terraform init
terraform workspace new prod
terraform apply -var-file=prod.tfvars
```

Then push to `main` — GitHub Actions builds the image, pushes to ECR, and triggers an ECS blue/green deploy.

## Cost optimization

The infrastructure scales from ~₹2,500/month at launch to ~₹18,000/month at 50k monthly visitors. Full breakdown and dials in [`docs/AWS-COST-OPTIMIZATION.md`](docs/AWS-COST-OPTIMIZATION.md).

## License

Proprietary — © Pyar, The Ethnic Label.
