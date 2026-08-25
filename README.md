# ShopMind

ShopMind is a full-stack conversational e-commerce platform built with Next.js 14, TypeScript, Tailwind CSS, Prisma, PostgreSQL + pgvector, NextAuth, Stripe, and the OpenAI Node SDK.

## Features

- Product catalog with filtering, pagination, and search
- Product detail pages with cart actions
- Email/password and Google OAuth authentication
- Account and order history pages
- Stripe Checkout and webhook-backed order confirmation
- Admin dashboard for products, orders, revenue, and top products
- Floating AI shopping assistant with tool/function calling
- Product semantic search using OpenAI embeddings and pgvector
- Docker Compose setup for local PostgreSQL with pgvector

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Copy environment variables:

```bash
cp .env.local.example .env
```

You may also copy the same values to `.env.local` for local Next.js overrides, but Prisma CLI commands such as `npm run db:migrate` read `.env`.

3. Start PostgreSQL with pgvector:

```bash
docker compose up -d
```

4. Create the database schema and seed data:

```bash
npm run db:migrate
npm run db:seed
```

5. Start the app:

```bash
npm run dev
```

The app runs at `http://localhost:3000`.

## Environment Variables

- `DATABASE_URL`: PostgreSQL connection string
- `NEXTAUTH_URL`: Local or deployed app URL
- `NEXTAUTH_SECRET`: Long random secret for NextAuth
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: Google OAuth credentials
- `OPENAI_API_KEY`: Enables AI chat and embedding generation
- `OPENAI_CHAT_MODEL`: Defaults to `gpt-4`
- `OPENAI_EMBEDDING_MODEL`: Defaults to `text-embedding-3-small`
- `STRIPE_SECRET_KEY`: Stripe secret key
- `STRIPE_WEBHOOK_SECRET`: Stripe webhook signing secret
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key
- `NEXT_PUBLIC_APP_URL`: Public URL used for checkout redirects

## Stripe Webhook

For local testing, forward Stripe webhooks to:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Then copy the signing secret into `STRIPE_WEBHOOK_SECRET`.

## Admin Login

The seed script creates:

- Email: `admin@shopmind.dev`
- Password: `admin12345`

## Deployment

- Frontend and API routes can run on Vercel.
- PostgreSQL + pgvector can run on Railway, Supabase, Neon with pgvector enabled, or AWS RDS-compatible PostgreSQL with pgvector support.
- Set all environment variables in the deployment provider.
- Run `prisma migrate deploy` during deployment before starting the app.
