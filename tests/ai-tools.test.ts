import { describe, expect, it } from "vitest";
import { executeAITool } from "@/lib/ai/tools";
import { planToMarkdown } from "@/lib/utils/export-itinerary";

describe("AI Orchestrator Tools", () => {
  it("optimizes multi-stop sequence using nearest neighbor geography", async () => {
    const raw = await executeAITool("optimize_trip_order", {
      startLatitude: 10.0, // Kochi-ish
      startLongitude: 76.2,
      stops: [
        { name: "Alleppey", latitude: 9.4981, longitude: 76.3388 },
        { name: "Munnar", latitude: 10.0889, longitude: 77.0595 },
        { name: "Athirappilly", latitude: 10.2851, longitude: 76.5698 },
      ],
    });

    const parsed = JSON.parse(raw) as { orderedStops: Array<{ name: string }> };
    expect(parsed.orderedStops).toHaveLength(3);
    expect(parsed.orderedStops[0].name).toBe("Athirappilly");
  });

  it("estimates trip budget accurately", async () => {
    const raw = await executeAITool("estimate_trip_budget", {
      totalBudget: 40000,
      travelers: 4,
      durationDays: 5,
      transportMode: "train",
      currency: "INR",
    });

    const parsed = JSON.parse(raw);
    expect(parsed.perPerson).toBe(10000);
    expect(parsed.dailyBudget).toBe(8000);
    const sum =
      parsed.transport +
      parsed.accommodation +
      parsed.food +
      parsed.activities +
      parsed.shopping +
      parsed.other;
    expect(sum).toBe(40000);
  });

  it("generates date-aligned itinerary frames", async () => {
    const raw = await executeAITool("generate_itinerary", {
      startDate: "2026-12-20",
      durationDays: 3,
      orderedStops: ["Athirappilly", "Munnar", "Alleppey"],
    });

    const parsed = JSON.parse(raw);
    expect(parsed.days).toHaveLength(3);
    expect(parsed.days[0].date).toBe("2026-12-20");
    expect(parsed.days[2].date).toBe("2026-12-22");
  });

  it("exports structured itinerary to clean Markdown", () => {
    const md = planToMarkdown({
      title: "Kerala 5-Day Escape",
      overview: "Waterfalls and backwaters route.",
      startingLocation: "Vizianagaram",
      destination: "Kerala",
      startDate: "2026-12-20",
      endDate: "2026-12-24",
      durationDays: 5,
      travelers: 4,
      budget: 40000,
      currency: "INR",
      transportMode: "train",
      interests: ["waterfalls"],
      destinations: [
        {
          name: "Munnar",
          address: "Munnar, Kerala",
          latitude: 10.0889,
          longitude: 77.0595,
          category: "nature",
        },
      ],
      days: [
        {
          dayNumber: 1,
          date: "2026-12-20",
          title: "Arrival",
          activities: [
            {
              title: "Tea Walk",
              description: "Evening stroll",
              type: "sightseeing",
              startTime: "04:00 PM",
              durationMinutes: 90,
              estimatedCost: 400,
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
      accommodationSuggestions: [],
      foodRecommendations: [
        { name: "Saravana Bhavan", area: "Munnar", specialty: "Kerala Sadya" },
      ],
      transportationSuggestions: ["Book overnight sleeper train to Ernakulam"],
      travelTips: ["Carry light rain gear"],
    });

    expect(md).toContain("# Kerala 5-Day Escape");
    expect(md).toContain("## Food Recommendations");
    expect(md).toContain("Saravana Bhavan");
    expect(md).toContain("## Transportation Suggestions");
  });
});
