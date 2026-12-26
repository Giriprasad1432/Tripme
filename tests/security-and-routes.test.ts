import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  resetRateLimitBuckets,
} from "@/lib/security/rate-limit";
import {
  createTripSchema,
  reorderActivitiesSchema,
} from "@/lib/validators/trip";
import { EXPLORE_DESTINATIONS } from "@/features/destinations/catalog";

describe("Security Rate Limiter", () => {
  it("allows requests within the window and blocks excess requests with Retry-After", () => {
    resetRateLimitBuckets();
    const key = "test:user-1";
    const start = 1_700_000_000_000;

    const first = checkRateLimit(key, 2, 60_000, start);
    const second = checkRateLimit(key, 2, 60_000, start + 1_000);
    const third = checkRateLimit(key, 2, 60_000, start + 2_000);

    expect(first.allowed).toBe(true);
    expect(first.remaining).toBe(1);
    expect(second.allowed).toBe(true);
    expect(second.remaining).toBe(0);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSeconds).toBeGreaterThanOrEqual(58);

    // Resets after window passes
    const afterWindow = checkRateLimit(key, 2, 60_000, start + 61_000);
    expect(afterWindow.allowed).toBe(true);
  });
});

describe("Itinerary Reorder & Trip Preferences Validation", () => {
  it("validates activity reorder payloads", () => {
    const valid = reorderActivitiesSchema.safeParse({
      dayId: "day-1",
      orderedActivityIds: ["act-2", "act-1", "act-3"],
    });
    expect(valid.success).toBe(true);

    const empty = reorderActivitiesSchema.safeParse({
      dayId: "day-1",
      orderedActivityIds: [],
    });
    expect(empty.success).toBe(false);
  });

  it("validates trip preferences object", () => {
    const valid = createTripSchema.safeParse({
      title: "Coorg Coffee Retreat",
      destination: "Coorg",
      startDate: "2026-12-28",
      endDate: "2026-12-31",
      budget: 24000,
      travelers: 3,
      preferences: {
        interests: ["waterfalls", "coffee"],
        accommodationStyle: "plantation homestay",
        pace: "relaxed",
      },
    });
    expect(valid.success).toBe(true);
  });
});

describe("Destination Catalog Integrity", () => {
  it("ensures every curated destination has valid coordinates and positive budget", () => {
    expect(EXPLORE_DESTINATIONS.length).toBeGreaterThanOrEqual(8);
    for (const dest of EXPLORE_DESTINATIONS) {
      expect(dest.latitude).toBeGreaterThanOrEqual(-90);
      expect(dest.latitude).toBeLessThanOrEqual(90);
      expect(dest.longitude).toBeGreaterThanOrEqual(-180);
      expect(dest.longitude).toBeLessThanOrEqual(180);
      expect(dest.estimatedBudgetInr).toBeGreaterThan(0);
    }
  });
});
