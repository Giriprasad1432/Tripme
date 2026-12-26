# TripMe Database Architecture & Migration Guide

## 1. Installed Versions & Connectivity Model

- **Prisma CLI / Client**: `^6.16.0` (configured via `prisma.config.ts` and `prisma/schema.prisma`)
- **Database**: Supabase PostgreSQL
- **Supabase Clients**:
  - `src/lib/supabase/client.ts`: Browser client (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  - `src/lib/supabase/server.ts`: SSR cookie-aware client (`NEXT_PUBLIC_SUPABASE_ANON_KEY`)
  - `src/lib/supabase/middleware.ts`: Session refresh & route protection
  - `src/lib/supabase/admin.ts`: Server-only privileged client (`SUPABASE_SERVICE_ROLE_KEY`)

### Development vs. Production Environment Separation

`prisma.config.ts` selects environment files by `NODE_ENV`:
- **Development (`NODE_ENV=development`)**: loads `.env.local`, `.env.development.local`, `.env.development`, `.env`.
- **Production (`NODE_ENV=production`)**: loads `.env.production.local`, `.env.production`, `.env` (or platform-injected variables on Vercel).

Use a **separate Supabase project** for Development and Production so migrations and tests never touch production user data.

---

## 2. Relational Schema Overview (`prisma/schema.prisma`)

- **`User`**: `id` (Supabase Auth UUID), `email` (`@unique`), `name`, `avatar`
- **`Trip`**: `ownerId -> User.id` (`CASCADE`), `title`, `startingLocation`, `destination`, `startDate`, `endDate`, `budget` (`Decimal(12,2)`), `currency`, `travelers`, `transportMode`, `preferences` (`Json?`)
- **`TripMember`**: `tripId -> Trip.id` (`CASCADE`), `userId -> User.id` (`CASCADE`), `role` (`OWNER | EDITOR | VIEWER`), `@@unique([tripId, userId])`
- **`TripDay`**: `tripId -> Trip.id` (`CASCADE`), `dayNumber`, `date`, `title`, `notes`, `@@unique([tripId, dayNumber])`
- **`Destination`**: `tripId -> Trip.id` (`CASCADE`), `latitude`, `longitude`, `orderIndex` (`@@index([tripId, orderIndex])`)
- **`Activity`**: `dayId -> TripDay.id` (`CASCADE`), `destinationId -> Destination.id` (`SET NULL`), `estimatedCost` (`Decimal(10,2)`), `orderIndex` (`@@index([dayId, orderIndex])`)
- **`Expense`**: `tripId -> Trip.id` (`CASCADE`), `userId -> User.id` (`CASCADE`), `category`, `amount` (`Decimal(12,2)`), `spentAt` (`@@index([tripId, spentAt])`)
- **`SavedPlace`**: `userId -> User.id` (`CASCADE`), `@@unique([userId, name, location])`
- **`AIConversation` & `AIMessage`**: `userId -> User.id` (`CASCADE`), `tripId -> Trip.id` (`SET NULL`)
- **`TripInvitation`**: `tripId -> Trip.id` (`CASCADE`), `inviterId -> User.id` (`SET NULL`), `token` (`@unique`), `status` (`PENDING | ACCEPTED | DECLINED | EXPIRED`)

---

## 3. Reviewed Migration Workflow & Rollback Procedures

**Do not use `prisma db push` in place of reviewed migrations.**

### Creating & Reviewing a Migration (Development)
1. Edit `prisma/schema.prisma`.
2. Validate syntax & connectivity:
   ```bash
   npx prisma validate
   ```
3. Generate & inspect SQL before applying:
   ```bash
   npx prisma migrate dev --create-only --name <descriptive_name>
   ```
   Review the generated file inside `prisma/migrations/<timestamp>_<name>/migration.sql`.
4. Apply the reviewed migration to the development database:
   ```bash
   npx prisma migrate dev
   ```

### Deploying Migrations (Staging / Production)
```bash
npx prisma migrate deploy
npx prisma migrate status
```

### Existing Migrations
1. `prisma/migrations/20261226000000_init/migration.sql` — Initial schema, enums, tables, indexes, and foreign keys.
2. `prisma/migrations/20261226010000_add_query_indexes/migration.sql` — Composite indexes for ordered activities, expenses, conversations, messages, and invitations, plus removal of the redundant `User_email_idx`.

### Rollback Procedure
Prisma Migrate creates forward-only SQL migrations. To roll back a migration safely:
1. Never delete an already-applied migration folder from Git history.
2. Create an explicit inverse migration (`npx prisma migrate dev --create-only --name revert_<name>`) containing the compensating `DROP INDEX` / `ALTER TABLE` statements, review it carefully (verifying no unintended data loss), and apply it via `npx prisma migrate deploy`.
3. If rolling back `20261226010000_add_query_indexes`, execute:
   ```sql
   DROP INDEX IF EXISTS "AIConversation_userId_updatedAt_idx";
   DROP INDEX IF EXISTS "AIMessage_conversationId_createdAt_idx";
   DROP INDEX IF EXISTS "Activity_dayId_orderIndex_idx";
   DROP INDEX IF EXISTS "Expense_tripId_spentAt_idx";
   DROP INDEX IF EXISTS "TripInvitation_tripId_status_idx";
   DROP INDEX IF EXISTS "TripInvitation_email_status_idx";
   CREATE INDEX "User_email_idx" ON "User"("email");
   ```
   Then record the rollback cleanly with `npx prisma migrate resolve`.

---

## 4. Row Level Security (`prisma/rls.sql`)

All 11 tables have RLS enabled (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY`).
- Helper `public.has_trip_access(target_trip_id, allowed_roles)` checks both `Trip."ownerId"` and `TripMember.role`.
- Trigger `on_auth_user_created` keeps `public."User"` synchronized with `auth.users`.
- Owners have exclusive `DELETE` access on `Trip` and management rights on `TripMember`.
- `OWNER` and `EDITOR` roles can manage `TripDay`, `Destination`, `Activity`, `Expense`, and `TripInvitation`.
- `SavedPlace`, `AIConversation`, and `AIMessage` are strictly scoped to `auth.uid()::text`.

Apply `prisma/rls.sql` via the **Supabase Dashboard → SQL Editor** after deploying migrations.

---

## 5. Live Database Verification

Run the automated database verification script once `.env.local` has valid Supabase PostgreSQL credentials:
```bash
npm run db:verify
```
This tests connectivity (`SELECT 1`), `User` creation, `Trip` + `TripDay` + `Destination` + `Activity` persistence, `Expense` decimal storage, and cross-user isolation, and cleans up temporary test records afterward.
