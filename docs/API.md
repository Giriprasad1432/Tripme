# TripMe REST API Documentation

All protected endpoints verify the Supabase authenticated session via `requireApiUser()` and return `401 Unauthorized` when unauthenticated.

---

## Health & Authentication

- **`GET /api/health`**
  - Checks PostgreSQL connectivity (`SELECT 1`), Supabase Auth env config, AI provider config, and OpenRouteService status.
  - Returns `200` (`status: "ok"`) or `503` (`status: "degraded"`).
- **`POST /api/auth/logout`**
  - Signs out the Supabase server session and clears auth cookies.
- **`GET /api/profile`** / **`PATCH /api/profile`**
  - Retrieves or updates the authenticated `User` record (`name`, `avatar`).

---

## Trips

- **`GET /api/trips`** — Lists all trips owned by or shared with the authenticated user, including total spent and `userRole`.
- **`POST /api/trips`** — Creates a trip (and optional `destinations`, `days`, `activities`, `preferences`) in a single Prisma transaction. Automatically creates an `OWNER` `TripMember` record.
- **`GET /api/trips/[id]`** — Returns full trip details (`destinations`, `days.activities`, `expenses`, `members`, `invitations`).
- **`PATCH /api/trips/[id]`** — Updates trip metadata, `preferences`, or `destinationOrder` (`OWNER` or `EDITOR`).
- **`DELETE /api/trips/[id]`** — Deletes a trip (`OWNER` only).
- **`POST /api/trips/[id]/duplicate`** — Clones a trip, its stops, days, and activities for the current user.

---

## Itinerary, Days, Stops & Activities

- **`POST /api/trips/[id]/days`** — Appends a `TripDay` (`OWNER` / `EDITOR`).
- **`PATCH /api/trips/[id]/days`** — Updates a day's `title` or `notes` (`OWNER` / `EDITOR`).
- **`POST /api/trips/[id]/destinations`** — Adds a geocoded `Destination` stop (`OWNER` / `EDITOR`).
- **`DELETE /api/trips/[id]/destinations/[destId]`** — Removes a stop (`OWNER` / `EDITOR`).
- **`POST /api/trips/[id]/activities`** — Adds an `Activity` to a day (`OWNER` / `EDITOR`).
- **`PATCH /api/trips/[id]/activities/reorder`** — Reorders activities within a day (`{ dayId, orderedActivityIds[] }`, `OWNER` / `EDITOR`).
- **`PATCH /api/activities/[id]`** / **`DELETE /api/activities/[id]`** — Updates or deletes an activity (`OWNER` / `EDITOR`).

---

## AI Travel Planner (Rate Limited)

- **`POST /api/ai/plan`** *(10 requests / min / user)*
  - Body: `{ prompt, startingLocation?, destination?, startDate?, endDate?, durationDays?, travelers?, budget?, currency?, transportMode?, interests?, accommodationStyle? }`
  - Runs the tool-calling AI orchestrator (`45s` per-request timeout), verifies coordinates and driving routes, validates output with `aiGeneratedPlanSchema`, and persists `AIConversation` + `AIMessage`.
- **`POST /api/ai/chat`** *(20 requests / min / user)*
  - Body: `{ conversationId?, message, tripId? }`
- **`POST /api/ai/regenerate`** *(10 requests / min / user)*
  - Body: `{ conversationId, feedback? }`
- **`GET /api/ai/conversations`**
  - Returns the user's 20 most recent AI planning sessions and message history.

Rate-limited requests return `429 Too Many Requests` with `Retry-After` and `X-RateLimit-*` headers.

---

## Maps & Destinations

- **`GET /api/destinations`** — Filters curated destinations by `?q=`, `?category=`, `?budget=` and enriches `isSaved` / `savedId` for signed-in users.
- **`GET /api/places/search?q=...&limit=6`** — Geocodes places via OpenRouteService with OpenStreetMap Nominatim fallback (`12s` timeout).
- **`POST /api/routes/calculate`** *(30 requests / min)* — Computes road distance, duration, segments, and GeoJSON polyline via OpenRouteService / OSRM (`12s` timeout).
- **`GET /api/saved`** / **`POST /api/saved`** / **`DELETE /api/saved/[id]`** — Manages `SavedPlace` bookmarks.

---

## Expenses & Budget

- **`GET /api/expenses?tripId=...`** — Lists expenses and returns decimal-exact `summary` (`plannedBudget`, `actualSpent`, `remainingBalance`, `perPersonBudget`, `perPersonSpent`, `byCategory`, `byTraveler`).
- **`POST /api/expenses`** — Records a new expense (`OWNER` / `EDITOR`).
- **`PATCH /api/expenses/[id]`** / **`DELETE /api/expenses/[id]`** — Edits or deletes an expense (`OWNER` / `EDITOR`).

---

## Group Collaboration

- **`GET /api/invitations`** — Lists pending incoming invitations for the user's email and sent invitations.
- **`POST /api/invitations`** — Sends an invitation (`EDITOR` or `VIEWER`) for a trip (`OWNER` / `EDITOR`).
- **`POST /api/invitations/[id]/respond`** — `{ action: "ACCEPT" | "DECLINE" }`; acceptance creates a `TripMember` transactionally.
- **`GET /api/trips/[id]/members`** — Returns the trip roster and pending invitations.
- **`PATCH /api/trips/[id]/members/[memberId]`** / **`DELETE /api/trips/[id]/members/[memberId]`** — Updates role (`OWNER` only) or removes a member (`OWNER` or self).
