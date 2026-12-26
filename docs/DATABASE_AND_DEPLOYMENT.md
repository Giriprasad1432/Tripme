# TripMe Database, Security & Deployment Guide

## 1. Environment Variables

Copy `.env.example` to `.env.local` (loaded by both Next.js and `prisma.config.ts`):

```env
DATABASE_URL=postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres

NEXT_PUBLIC_SUPABASE_URL=https://[PROJECT-REF].supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...

AI_API_KEY=...
AI_MODEL=gpt-4o-mini
AI_PROVIDER=openai
AI_BASE_URL=

OPENROUTESERVICE_API_KEY=

NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Never commit `.env` or `.env.local` (both are ignored in `.gitignore`).

---

## 2. Database Setup & Migrations (Supabase + Prisma)

1. Generate Prisma Client:
   ```bash
   npx prisma generate
   ```
2. Apply reviewed migrations to Supabase PostgreSQL (see [Database Architecture & Rollback Guide](DATABASE_ARCHITECTURE.md)):
   ```bash
   npx prisma migrate deploy
   npx prisma migrate status
   ```
3. Enable **Row Level Security (RLS)** on all PostgreSQL tables by executing the SQL script in [`prisma/rls.sql`](../prisma/rls.sql) inside the **Supabase Dashboard → SQL Editor**.
4. Run the automated database verification script and check `/api/health`:
   ```bash
   npm run db:verify
   curl http://localhost:3000/api/health
   ```

---

## 3. Supabase Authentication Setup

1. In **Supabase Dashboard → Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production Vercel domain).
   - Add `http://localhost:3000/auth/callback` and `https://your-domain.vercel.app/auth/callback` to **Redirect URLs**.
2. Email/Password auth is supported out of the box via `/signup`, `/login`, and `/forgot-password`.

---

## 4. Testing Instructions

Run automated unit & validation tests, TypeScript check, and production build:

```bash
npm run typecheck
npm test
npm run build
```

Test suites in `tests/`:
- `tests/money-and-budget.test.ts` — Decimal arithmetic, INR formatting, category & per-person expense calculations.
- `tests/validators-and-permissions.test.ts` — Role resolution (`OWNER`, `EDITOR`, `VIEWER`), Zod trip/AI/expense schemas.
- `tests/ai-tools.test.ts` — Stop sequence optimization, budget estimation, itinerary frame generation, Markdown export.
- `tests/security-and-routes.test.ts` — Sliding-window rate limiter, activity reorder validation, trip preferences schema, destination catalog integrity.

---

## 5. Vercel Deployment Checklist

1. Push repository to GitHub.
2. Import the project in **Vercel**.
3. Configure all environment variables from `.env.example` in **Vercel Project Settings → Environment Variables** (set `NEXT_PUBLIC_APP_URL` to your production URL).
4. Set Build Command to:
   ```bash
   npx prisma generate && npm run build
   ```
5. Ensure `prisma migrate deploy` and `prisma/rls.sql` have been applied to your production Supabase database.
6. Deploy and verify `/api/health`.
