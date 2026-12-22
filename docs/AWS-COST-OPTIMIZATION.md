# AWS Cost Optimization — Pyar

The infrastructure is designed to **scale with revenue, not ahead of it.**
All figures below are rough monthly estimates in INR (₹83 ≈ $1) at `ap-south-1` published rates (Q4 2025). Validate on launch day with your actual usage.

## Three traffic tiers

| Tier         | Profile                                | Est. monthly | What runs                                               |
| ------------ | -------------------------------------- | ------------ | ------------------------------------------------------- |
| **Launch**   | < 5k visitors/mo, < 50 orders/mo       | **₹2,500**   | Everything serverless-minimum, 1 Spot task              |
| **Growth**  | 10k–30k visitors/mo, 100–500 orders    | **₹6,000**   | Occasional autoscale to 2–3 tasks, Aurora bursts to 1 ACU |
| **Scale**    | 50k+ visitors/mo, 1000+ orders         | **₹18,000**  | 3–6 Spot tasks, Aurora up to 2 ACU, higher CDN egress    |

## Line-by-line

| Service                       | Launch    | Growth    | Scale     | Notes                                                       |
| ----------------------------- | --------- | --------- | --------- | ----------------------------------------------------------- |
| **Fargate Spot** (ARM64)      | ₹900      | ₹1,900    | ₹5,500    | 1 → 6 tasks, 0.5 vCPU / 1 GB. Spot ≈ 70% cheaper            |
| **ALB**                       | ₹1,350    | ₹1,500    | ₹1,800    | Fixed hourly + LCU; use **one** ALB for shop + admin        |
| **Aurora Serverless v2**      | ₹600      | ₹1,100    | ₹3,500    | 0.5 ACU min; scales per-second                              |
| **ElastiCache Serverless**    | ₹200      | ₹400      | ₹900      | Starts billing only above min threshold                     |
| **RDS Proxy**                 | ₹550      | ₹550      | ₹550      | Essential for pooled app-server connections                 |
| **S3 (media)**                | ₹50       | ₹150      | ₹400      | Standard tier — move old originals to IT after 90d          |
| **CloudFront**                | ₹100      | ₹300      | ₹1,200    | Price Class 100 (India+SEA+US+EU). ~₹7/GB egress above free |
| **SES**                       | ₹0        | ₹80       | ₹300      | First 62k/mo free from EC2/ECS, then ₹8.3/1k emails         |
| **CloudWatch Logs + Metrics** | ₹200      | ₹400      | ₹700      | 14-day retention; filter noisy logs                         |
| **NAT Gateway**               | ₹2,700    | ₹2,800    | ₹3,200    | **Biggest fixed cost** — see mitigations below              |
| **Route 53 + ACM**            | ₹60       | ₹60       | ₹60       | Fixed, trivial                                              |
| **Secrets Manager**           | ₹90       | ₹90       | ₹90       | ₹33/secret/mo + API calls                                   |
| **Backup (Aurora snapshots)** | ₹60       | ₹150      | ₹400      | 7-day retention                                             |
| **Total**                     | **~₹6,860** | **~₹9,480** | **~₹18,600** |                                                           |

> The **Launch** figure of "₹2,500" assumes we skip the NAT Gateway entirely (see below). With NAT it's ~₹6,800.

## The NAT Gateway question

NAT is the single most expensive always-on item (~₹2,700/mo). Three ways to tame it:

### Option A — NAT-less at launch
Put Fargate in public subnets with a strict SG and no public IPs. Use **VPC endpoints** for S3, ECR, Secrets Manager (free gateway + ~₹700/mo total for interface endpoints). **Savings: ~₹2,000/mo**. Adopted by many Indian D2C teams at launch.

### Option B — Fck-NAT (self-hosted on a `t4g.nano`)
A single `t4g.nano` EC2 (~₹180/mo) running [Fck-NAT](https://fck-nat.dev/) replaces the managed NAT. **Savings: ~₹2,500/mo**. Acceptable for pre-Series-A traffic; single-point-of-failure risk is mitigated by auto-replacement ASG.

### Option C — Managed NAT (default)
Simplest; what Terraform ships. Pick this when revenue > ₹5L/mo and ops simplicity matters.

**Default:** `terraform apply` provisions a managed NAT. Toggle to A/B as traffic grows.

## Levers you can pull in `prod.tfvars`

| Variable                | Effect                                                    |
| ----------------------- | --------------------------------------------------------- |
| `aurora_min_capacity`   | 0.5 → floor; raise if you see lag on first requests       |
| `aurora_max_capacity`   | Hard cap on bursts                                        |
| `fargate_min_tasks`     | Keep at 1 unless you need instant warmth                  |
| `fargate_max_tasks`     | Cap on autoscale                                          |
| `use_fargate_spot`      | Flip to `false` for mission-critical weeks (sale days)    |

## Rules of thumb

1. **Don't pre-provision.** Every service here either scales to-zero-ish or has hourly minimums only worth paying.
2. **ARM64 everywhere.** Graviton2 Fargate is ~20% cheaper than x86 with no code change for Node.js.
3. **Cache hard.** Next.js ISR (5–60 min revalidate) + CloudFront for images. Target > 90% cache hit on media.
4. **Media TTL = 30 days.** Already set in `next.config.js` + CloudFront.
5. **ECR lifecycle policy** keeps only 10 most-recent images → saves ₹300–500/mo on big catalogues.
6. **Budget alarm** at 60% and 90% of your monthly cap (configured in `budget.tf`).
7. **Use AWS Compute Optimizer** after 30 days — it will suggest cheaper Fargate shapes if you overprovisioned.
8. **Right-size logs.** Drop debug lines to `info` or higher in prod; move slow logs to S3 via subscription if they grow.

## When to graduate

- **1000+ orders/day** → consider RDS read replicas, dedicated Aurora instance + Reserved Instance pricing.
- **10k+ products** → OpenSearch for search; keep Postgres for catalogue.
- **International traffic** → bump CloudFront to Price Class 200; evaluate a second region for latency-sensitive markets.
- **Daily peak traffic predictable** → **scheduled** Fargate autoscaling (predictable warm-up vs reactive).
