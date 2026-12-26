# TripMe Frontend-to-Backend Integration Map

This document maps every frontend page, form, and interactive control to its backend API endpoint, Zod validator, authorization policy, and Prisma database model.

---

## 1. Public & Discovery Pages

| Frontend Route / Component | User Action / Control | Backend Endpoint / Service | Auth & Persistence |
| --- | --- | --- | --- |
| `/` (`src/components/landing/hero-prompt-bar.tsx`) | Submit natural-language trip prompt | Navigates to `/ai-planner?prompt=...` | Protected by middleware |
| `/explore` (`src/components/discovery/destination-explorer.tsx`) | Load saved state & filter catalog | `GET /api/destinations?q=&category=&budget=` | Optional auth (`SavedPlace` lookup) |
| `/explore` (`DestinationExplorer`) | Bookmark / unbookmark destination | `POST /api/saved`, `DELETE /api/saved/[id]` | Authenticated (`SavedPlace`) |

## 2. Authentication Pages

| Frontend Route | Form / Action | Backend / Supabase Integration |
| --- | --- | --- |
| `/signup` | Register user account | `supabase.auth.signUp()` → synced to `User` on session via `getCurrentUser()` |
| `/login` | Sign in with email/password | `supabase.auth.signInWithPassword()` → session cookies managed by `src/middleware.ts` |
| `/forgot-password` | Request password reset email | `supabase.auth.resetPasswordForEmail()` → redirects to `/auth/callback?next=/settings` |
| `/auth/callback` | Exchange auth code for session | `GET /auth/callback` (`supabase.auth.exchangeCodeForSession()`) |
| Sidebar Logout (`DashboardShell`) | Sign out | `supabase.auth.signOut()` + `POST /api/auth/logout` |

## 3. Dashboard & User Profile

| Frontend Route | Data / Form | Backend Source |
| --- | --- | --- |
| `/dashboard` | Welcome, upcoming & previous trips, stats, budget utilization, saved places, recent activities & expenses | Server Component querying `Trip`, `TripDay`, `Destination`, `Activity`, `Expense`, `SavedPlace`, `TripInvitation` via Prisma |
| `/profile` | View & update display name / avatar | `GET /api/profile`, `PATCH /api/profile` (`User`) |
| `/settings` | View currency defaults & live service health | Server-side config checks + `GET /api/health` |
| `/saved` | List & remove saved places | `GET /api/saved`, `DELETE /api/saved/[id]` (`SavedPlace`) |

## 4. AI Travel Planner (`/ai-planner`)

| UI Control (`src/components/ai/ai-planner-client.tsx`) | Backend Endpoint | Validation & Storage |
| --- | --- | --- |
| Submit initial trip prompt + preferences | `POST /api/ai/plan` | `aiPlanRequestSchema`, `aiGeneratedPlanSchema`, rate limited (10/min), persists `AIConversation` + `AIMessage` |
| Follow-up chat adjustments | `POST /api/ai/chat` | `aiChatRequestSchema`, rate limited (20/min), persists `AIMessage` |
| Regenerate itinerary | `POST /api/ai/regenerate` | `aiRegenerateRequestSchema`, rate limited (10/min), persists `AIMessage` |
| Load recent conversations | `GET /api/ai/conversations` | Authenticated user's `AIConversation` + `AIMessage` records |
| Save generated itinerary | `POST /api/trips` | `createTripSchema`, transactional insert into `Trip`, `TripMember`, `Destination`, `TripDay`, `Activity` |
| Export itinerary (`.md`) | Client-side formatter (`planToMarkdown`) | Zero-network file download |

## 5. Trip Management & Three-Panel Workspace

| UI Control | Backend Endpoint | Role Requirement |
| --- | --- | --- |
| List trips (`/trips`) | `GET /api/trips` | `OWNER` / `EDITOR` / `VIEWER` |
| Create manual trip (`/trips/new`) | `GET /api/places/search`, `POST /api/trips` | Authenticated user (`OWNER`) |
| Duplicate / Delete trip | `POST /api/trips/[id]/duplicate`, `DELETE /api/trips/[id]` | Duplicate: member; Delete: `OWNER` only |
| Edit trip metadata & preferences | `PATCH /api/trips/[id]` | `OWNER` / `EDITOR` |
| Add / Remove / Reorder stops | `POST /api/trips/[id]/destinations`, `DELETE /api/trips/[id]/destinations/[destId]`, `PATCH /api/trips/[id]` (`destinationOrder`) | `OWNER` / `EDITOR` |
| Calculate road route polyline & duration | `POST /api/routes/calculate` | Rate limited (30/min), calls OpenRouteService / OSRM |
| Add / Update day notes | `POST /api/trips/[id]/days`, `PATCH /api/trips/[id]/days` | `OWNER` / `EDITOR` |
| Add / Edit / Delete / Reorder activities | `POST /api/trips/[id]/activities`, `PATCH /api/activities/[id]`, `DELETE /api/activities/[id]`, `PATCH /api/trips/[id]/activities/reorder` | `OWNER` / `EDITOR` |

## 6. Budget & Collaboration

| UI Control | Backend Endpoint | Role Requirement |
| --- | --- | --- |
| Budget analytics & expenses (`/trips/[tripId]/budget` & Budget tab) | `GET /api/expenses?tripId=...`, `POST /api/expenses`, `PATCH /api/expenses/[id]`, `DELETE /api/expenses/[id]` | Read: all members; Write: `OWNER` / `EDITOR` |
| Send group invite | `POST /api/invitations` | `OWNER` / `EDITOR` |
| View & respond to invites (`/groups`) | `GET /api/invitations`, `POST /api/invitations/[id]/respond` | Invitee email match |
| Manage member roles / remove member | `GET /api/trips/[id]/members`, `PATCH /api/trips/[id]/members/[memberId]`, `DELETE /api/trips/[id]/members/[memberId]` | Role change: `OWNER`; Remove: `OWNER` or self |
