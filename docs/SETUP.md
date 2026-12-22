# Local Setup

## Prereqs

- Node 20+
- Docker Desktop (for Postgres + Redis)
- A Cashfree test account (free)
- A Google OAuth client set up with `http://localhost:3000` as an authorized origin

## Option A — Docker-only

```bash
cp .env.example apps/web/.env.local   # fill test values below
docker compose up --build
# open http://localhost:3000
```

The compose stack mounts a Postgres volume and automatically runs Next.js in production mode after the build. Note: migrations are NOT run automatically — the first time, do:

```bash
docker compose exec web npx prisma migrate deploy
docker compose exec web npx prisma db seed
```

## Option B — Node locally, data in Docker

Faster inner loop. Keep Postgres + Redis in Docker and run Next.js on the host:

```bash
docker compose up -d postgres redis
cp .env.example apps/web/.env.local
cd apps/web
npm install
npx prisma migrate dev
npx prisma db seed
npm run dev
# http://localhost:3000
```

## Minimum .env.local values for local dev

```
NODE_ENV=development
NEXT_PUBLIC_SITE_URL=http://localhost:3000

DATABASE_URL="postgresql://pyar:pyar@localhost:5432/pyar?schema=public"
DIRECT_URL="postgresql://pyar:pyar@localhost:5432/pyar?schema=public"
REDIS_URL="redis://localhost:6379"

NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET="any-dev-string-at-least-32-chars-long-xxxxxxx"

# Google OAuth (any scheme works for localhost once added as Authorized origin)
GOOGLE_CLIENT_ID=xxxxxxxxxxxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=xxxxxxxxxxxx

# Cashfree TEST creds
CASHFREE_ENV=TEST
CASHFREE_APP_ID=TEST_xxxxxxxxxxxx
CASHFREE_SECRET_KEY=TEST_xxxxxxxxxxxx
CASHFREE_WEBHOOK_SECRET=any-random-string
NEXT_PUBLIC_CASHFREE_MODE=sandbox

# SES is not required for dev — OTP/magic link emails will log to console
# if SES_FROM_EMAIL is unset.
SES_FROM_EMAIL=
AWS_REGION=ap-south-1

ADMIN_SEED_EMAIL=admin@pyar.in
ADMIN_SEED_PASSWORD=ChangeMe123!
```

## Testing the payment flow locally

Cashfree webhooks don't reach `localhost`. Use [`cloudflared`](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) or [`ngrok`](https://ngrok.com/) to expose port 3000:

```bash
cloudflared tunnel --url http://localhost:3000
```

Set the Cashfree Dashboard webhook URL to the tunnel + `/api/webhooks/cashfree`. Use test card `4111 1111 1111 1111`, any CVV, future expiry. For UPI, use Cashfree's test VPAs from their docs.

## Admin

After seeding:
- URL: `http://localhost:3000/admin`
- Email: value of `ADMIN_SEED_EMAIL`
- Password: value of `ADMIN_SEED_PASSWORD`

## Common tasks

```bash
npm run prisma:studio      # browse the DB visually
npm run prisma:migrate     # create a new migration from schema.prisma changes
npm run typecheck          # tsc --noEmit
npm run lint               # next lint
```

## Troubleshooting

- **Images blank** — the seed uses `S3_PUBLIC_BASE_URL` for placeholder URLs; set it to a CDN you control, or upload sample images and re-seed.
- **NextAuth session empty on server** — missing `NEXTAUTH_SECRET`.
- **`prisma migrate dev` hangs** — Docker Postgres isn't ready; run `docker compose logs postgres`.
- **OTP shows up in console** — expected when MSG91 / SES aren't configured; it's an intentional dev fallback.
