import { describe, expect, it } from "vitest";
import { resolveTripRole } from "@/lib/auth/session";
import { createTripSchema } from "@/lib/validators/trip";
import { aiGeneratedPlanSchema } from "@/lib/validators/ai";
import { createExpenseSchema } from "@/lib/validators/expense";

describe("Validators & Trip Permissions", () => {
  it("resolves OWNER, EDITOR, VIEWER, and unauthorized roles", () => {
    const trip = {
      ownerId: "owner-1",
      members: [
        { userId: "owner-1", role: "OWNER" as const },
        { userId: "editor-1", role: "EDITOR" as const },
        { userId: "viewer-1", role: "VIEWER" as const },
      ],
    };

    expect(resolveTripRole(trip, "owner-1")).toBe("OWNER");
    expect(resolveTripRole(trip, "editor-1")).toBe("EDITOR");
    expect(resolveTripRole(trip, "viewer-1")).toBe("VIEWER");
    expect(resolveTripRole(trip, "stranger-1")).toBeNull();
  });

  it("validates trip creation payload", () => {
    const valid = createTripSchema.safeParse({
      title: "Kerala 5-Day Adventure",
      startingLocation: "Vizianagaram",
      destination: "Kerala",
      startDate: "2026-12-20",
      endDate: "2026-12-25",
      budget: 40000,
      currency: "INR",
      travelers: 4,
      transportMode: "train",
    });

    expect(valid.success).toBe(true);

    const invalid = createTripSchema.safeParse({
      title: "A",
      destination: "",
      budget: -500,
    });
    expect(invalid.success).toBe(false);
  });

  it("validates structured AI itinerary JSON output", () => {
    const result = aiGeneratedPlanSchema.safeParse({
      title: "Kerala Waterfalls & Backwaters",
      overview: "A 5-day nature and adventure escape across Athirappilly, Munnar, and Alleppey.",
      startingLocation: "Vizianagaram",
      destination: "Kerala",
      startDate: "2026-12-20",
      endDate: "2026-12-24",
      durationDays: 5,
      travelers: 4,
      budget: 40000,
      currency: "INR",
      transportMode: "train",
      interests: ["waterfalls", "nature", "adventure"],
      destinations: [
        {
          name: "Munnar",
          address: "Munnar, Idukki, Kerala",
          latitude: 10.0889,
          longitude: 77.0595,
          category: "nature",
        },
      ],
      days: [
        {
          dayNumber: 1,
          date: "2026-12-20",
          title: "Arrival & Tea Hills",
          activities: [
            {
              title: "Eravikulam National Park",
              description: "Morning hill walk and valley viewpoints.",
              type: "adventure",
              startTime: "09:00 AM",
              durationMinutes: 150,
              estimatedCost: 800,
              locationName: "Munnar",
            },
          ],
        },
      ],
      budgetBreakdown: {
        transport: 10000,
        accommodation: 13600,
        food: 8000,
        activities: 5600,
        shopping: 1680,
        other: 1120,
        totalEstimated: 40000,
        perPerson: 10000,
      },
      accommodationSuggestions: [
        {
          name: "Munnar Tea Valley Homestay",
          area: "Chithirapuram",
          priceRangePerNight: "₹2,500 - ₹3,500",
          style: "Homestay",
        },
      ],
      travelTips: ["Carry light rain jackets for misty hill mornings."],
    });

    expect(result.success).toBe(true);
  });

  it("rejects negative or zero expenses", () => {
    const res = createExpenseSchema.safeParse({
      tripId: "trip-1",
      category: "FOOD",
      amount: 0,
      description: "Breakfast",
    });
    expect(res.success).toBe(false);
  });
});
