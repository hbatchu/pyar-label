# Architecture

## System overview

```
                     ┌──────────────────────────────┐
  users (IN)  ───►   │  Route 53  →  CloudFront      │ ─── static media (S3)
                     │  (www + root → ALB origin)    │
                     └───────────────┬──────────────┘
                                     │
                           HTTPS (TLSv1.3, ACM)
                                     │
                            ┌────────▼─────────┐
                            │   ALB (public)   │  /api/health
                            └────────┬─────────┘
                                     │
                     ┌───────────────▼────────────────┐
                     │   ECS Fargate (Spot) — ARM64   │  Next.js SSR + API
                     │   autoscale 1→N on CPU 60%     │
                     └────┬────────────┬──────────────┘
                          │            │
                          │            └────► SES  (transactional email)
                          │            └────► S3   (media uploads)
                          │            └────► CloudFront invalidations
                          │            └────► Cashfree API (payments)
                          │
          ┌───────────────┴───────────────────┐
          │                                   │
          ▼                                   ▼
   RDS Proxy ──► Aurora PGv2         ElastiCache Serverless Redis
   (connection pooling)              (sessions, cart, OTP, rate-limit)
```

## Request lifecycle — a product page

1. User hits `pyar.co.in/product/maroon-zardozi-lehenga`.
2. Route 53 → CloudFront.
3. CloudFront forwards to ALB (HTML is not cached by CloudFront itself — Next.js ISR handles it).
4. ALB → one Fargate task running `node server.js`.
5. Next.js app router renders the Server Component:
   - Reads product from Postgres via Prisma (`prisma.product.findUnique`).
   - Reads session from NextAuth JWT cookie.
   - Fires product + breadcrumb JSON-LD inline.
6. Response cached by Next.js `revalidate = 300` (ISR). Static chunks come from `/_next/static/*` with `immutable` cache header.
7. Browser requests images from `cdn.pyar.co.in` — CloudFront serves from S3 edge cache.

## Request lifecycle — a checkout

1. `POST /api/checkout` → Next.js route handler.
2. Validates with Zod, re-computes totals server-side (clients never set price).
3. One Prisma transaction:
   - Snapshots the shipping address.
   - Creates the `Order` + `OrderLine`s.
   - Reserves `InventoryItem.reserved += qty`.
4. Calls Cashfree `createOrder` → gets `payment_session_id`.
5. Returns to the browser; the Cashfree Drop-in SDK handles the user's payment.
6. Cashfree posts a webhook to `POST /api/webhooks/cashfree`:
   - Signature verified with HMAC-SHA256.
   - Idempotent: payment id dedupes.
   - On `SUCCESS` → order → `CONFIRMED`, consumes reservation (quantity decrement + `StockMovement`), sends SES confirmation email.
   - On `FAILED` → order → `FAILED`, releases reservation.
7. Fulfillment is manual: an admin enters the tracking id + shipping partner on the order (`POST /api/admin/orders/[orderNumber]/ship`) → writes a `Shipment` and moves `Order.status` to SHIPPED/OUT_FOR_DELIVERY/DELIVERED. This surfaces on the customer's order page.

## Data model (high level)

| Area           | Key tables                                                                |
| -------------- | ------------------------------------------------------------------------- |
| Auth           | `User`, `Account`, `Session`, `VerificationToken`, `Otp`                  |
| Catalogue      | `Product`, `ProductVariant`, `ProductMedia`, `Category`, `Collection`     |
| Inventory      | `Location`, `InventoryItem` (quantity, reserved), `StockMovement`         |
| Cart & orders  | `Cart`, `CartLine`, `Order`, `OrderLine`, `OrderEvent`                    |
| Payments       | `Payment`, `Refund`                                                       |
| Shipping       | `Shipment`, `ShipmentEvent`                                               |
| Marketing      | `Coupon`, `Banner`, `Newsletter`, `Page`, `WishlistItem`, `Review`        |
| Admin          | `AuditLog`                                                                |

See [`apps/web/prisma/schema.prisma`](../apps/web/prisma/schema.prisma) for the full definition.

## Security model

- **Secrets** — everything sensitive lives in AWS Secrets Manager; tasks pull via `valueFrom`. No `.env` files in the image.
- **IAM** — least-privilege task role: SES send, S3 object CRUD on the media bucket only, CloudFront invalidation.
- **Payments** — all amount recomputation is server-side; the client only chooses variant + qty. Cashfree webhook signature is HMAC-verified. We never store PANs; Cashfree is PCI-DSS Level 1.
- **Auth** — passwords hashed with bcrypt-12; OTPs hashed + 10-min expiry + 5-try lock; sessions as JWTs with 30-day sliding window; Google OAuth + Email magic links via NextAuth.
- **Rate limits** — Redis sliding window on `/api/auth/*` and OTP endpoints.
- **Transport** — HSTS + TLS 1.3 at ALB + CloudFront. HTTP always redirects to HTTPS.
- **Headers** — `X-Frame-Options`, CSP-friendly defaults, `Referrer-Policy: strict-origin-when-cross-origin`.
- **DB** — private subnets only, Aurora proxy with TLS required, encryption at rest with KMS.

## Observability

- **CloudWatch Logs** — Fargate `awslogs` driver, 14-day retention.
- **Container Insights** — enabled on the ECS cluster.
- **Sentry** — client + server error tracking (`SENTRY_DSN` env).
- **Health** — `/api/health` pings Postgres with `SELECT 1`; ALB health check uses it.
- **Metrics** — recommended CloudWatch alarms: ALB 5xx rate, Fargate CPU > 85% for 5m, Aurora ACU at ceiling.

## Scaling heuristics

| Metric                        | Action                                          |
| ----------------------------- | ----------------------------------------------- |
| Fargate CPU > 60% (sustained) | Autoscaler adds a task                          |
| Aurora ACU hits ceiling       | Raise `aurora_max_capacity`                     |
| Redis ECPUs > 80% ceiling     | Raise `cache_usage_limits.ecpu_per_second.maximum` |
| CloudFront cache hit < 85%    | Audit cache keys; move to Price Class 200       |
| Product count > 10k           | Enable Prisma full-text; eval OpenSearch move   |
