import { describe, expect, it } from "vitest";
import { executeAITool } from "@/lib/ai/tools";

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
});
