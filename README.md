# TripMe — AI-Powered Intelligent Travel Planning Platform

**Tagline:** *Your Journey. Your Budget. Your Adventure.*

TripMe is a full-stack intelligent travel planning platform built with Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, Supabase PostgreSQL & Auth, Leaflet + OpenRouteService routing, and a modular tool-calling AI orchestrator.

---

## Key Features

- **Conversational AI Travel Planner (`/ai-planner`)**: Describe trips in natural language (e.g., *"Plan a 5-day trip to Kerala for 4 friends within ₹40,000 starting from Vizianagaram"*). The AI orchestrator calls geocoding, route calculation, stop optimization, and budget estimation tools to produce a Zod-validated structured itinerary before saving.
- **Three-Panel Trip Workspace (`/trips/[tripId]`)**:
  - **Left Panel**: Trip overview, day navigation, destination stop list with drag-and-drop reordering, and day-wise activities CRUD.
  - **Center Panel**: Live interactive Leaflet + OpenStreetMap map with numbered markers, popups, route polylines, and real driving distances/durations.
  - **Right Panel**: Route segment breakdowns, contextual AI assistant, budget snapshot, and attraction discovery.
- **Smart Budget & Expense Tracker (`/trips/[tripId]/budget`)**: Decimal-accurate calculations (`decimal.js`), category charts (Recharts), per-person expense splits, and add/edit/delete expense management.
- **Destination Discovery (`/explore` & `/saved`)**: Searchable catalog filtered by category (`Nature`, `Mountains`, `Beaches`, `Adventure`, `Culture`) and per-person budget, with place saving.
- **Group Collaboration (`/groups` & Travelers tab)**: Invite companions by email, accept/decline invitations, and enforce `OWNER`, `EDITOR`, and `VIEWER` permissions.

---

## Tech Stack

- **Frontend**: Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS, Radix UI / shadcn-style components, Lucide Icons
- **State & Forms**: Zustand, TanStack Query, React Hook Form, Zod, Recharts, `decimal.js`, `date-fns`
- **Backend & Database**: Next.js Route Handlers, Prisma ORM, Supabase PostgreSQL & Authentication
- **Maps & Routing**: Leaflet, OpenStreetMap, OpenRouteService (with OSRM/Nominatim fallback)
- **AI**: Modular provider interface supporting OpenAI-compatible and Google Gemini tool calling

---

## Local Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local` (and `.env` for Prisma CLI):
```bash
cp .env.example .env.local
```

Required variables:
- `DATABASE_URL`: Supabase PostgreSQL pooled connection string
- `DIRECT_URL`: Supabase PostgreSQL direct connection string (for Prisma migrations)
- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous public key
- `SUPABASE_SERVICE_ROLE_KEY`: Server-only Supabase service role key
- `AI_API_KEY`: API key for your LLM provider (OpenAI or Gemini)
- `AI_MODEL`: Model name (e.g., `gpt-4o-mini` or `gemini-2.5-flash`)
- `AI_PROVIDER`: `openai` or `gemini` (optional `AI_BASE_URL` for compatible providers)
- `OPENROUTESERVICE_API_KEY`: Optional API key from openrouteservice.org for higher rate limits (falls back to public OSRM/Nominatim if omitted)

### 3. Push Database Schema & Apply Row Level Security
```bash
npx prisma generate
npx prisma db push
```
Then run the SQL inside [`prisma/rls.sql`](prisma/rls.sql) in the **Supabase SQL Editor** to enable Row Level Security (RLS) policies on all tables.

### 4. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000`.

### 5. Run Tests & Typecheck
```bash
npm run typecheck
npm test
npm run build
```

---

## Project Structure

- `src/app/(marketing)/` — Public landing page (`/`) and Explore catalog (`/explore`)
- `src/app/(auth)/` — Login, signup, and password reset pages
- `src/app/(dashboard)/` — Protected dashboard, trips, workspace, budget, AI planner, saved places, groups, profile, settings
- `src/app/api/` — REST API handlers with Zod validation and session/role authorization
- `src/lib/ai/` — Modular LLM providers, 7 specialized travel tools, prompts, and orchestrator
- `src/lib/maps/` — Geocoding (`OpenRouteService` / `Nominatim`) and driving route calculation (`OpenRouteService` / `OSRM`)
- `prisma/` — `schema.prisma`, `migrations/`, and `rls.sql`
- `docs/` — Architecture, API, database, and deployment documentation

---

## Documentation

- [Frontend-to-Backend Integration Map](docs/INTEGRATION.md)
- [REST API Reference](docs/API.md)
- [Database, Security & Deployment Guide](docs/DATABASE_AND_DEPLOYMENT.md)
