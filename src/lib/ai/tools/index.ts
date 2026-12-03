import Decimal from "decimal.js";
import { addDays, format } from "date-fns";
import { searchPlacesExternal } from "@/lib/maps/geocoding";
import { calculateRouteExternal } from "@/lib/maps/routing";
import type { LLMToolDefinition } from "@/lib/ai/providers/types";

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const AI_TOOLS: LLMToolDefinition[] = [
  {
    name: "search_destinations",
    description:
      "Search real tourist locations and landmarks via geocoding to get verified names and coordinates.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query, e.g. 'Munnar waterfalls Kerala'" },
        limit: { type: "number", description: "Max results (1-8)" },
      },
      required: ["query"],
    },
  },
  {
    name: "get_place_details",
    description:
      "Retrieve verified coordinates, region, and address details for a specific destination.",
    parameters: {
      type: "object",
      properties: {
        placeName: { type: "string" },
        region: { type: "string", description: "Country or state context" },
      },
      required: ["placeName"],
    },
  },
  {
    name: "calculate_route",
    description:
      "Calculate real driving distances (km) and travel durations (minutes) between ordered waypoints using OpenRouteService/OSRM.",
    parameters: {
      type: "object",
      properties: {
        waypoints: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              latitude: { type: "number" },
              longitude: { type: "number" },
            },
            required: ["latitude", "longitude"],
          },
        },
        profile: {
          type: "string",
          enum: ["driving-car", "foot-walking", "cycling-regular"],
        },
      },
      required: ["waypoints"],
    },
  },
  {
    name: "estimate_trip_budget",
    description:
      "Calculate decimal-accurate category-wise budget allocation and per-person breakdown.",
    parameters: {
      type: "object",
      properties: {
        totalBudget: { type: "number" },
        travelers: { type: "number" },
        durationDays: { type: "number" },
        transportMode: { type: "string" },
        currency: { type: "string" },
      },
      required: ["totalBudget", "travelers", "durationDays"],
    },
  },
  {
    name: "optimize_trip_order",
    description:
      "Sort multi-stop destinations into an efficient geographical sequence from the starting location to minimize backtracking.",
    parameters: {
      type: "object",
      properties: {
        startLatitude: { type: "number" },
        startLongitude: { type: "number" },
        stops: {
          type: "array",
          items: {
            type: "object",
            properties: {
              name: { type: "string" },
              latitude: { type: "number" },
              longitude: { type: "number" },
              category: { type: "string" },
            },
            required: ["name", "latitude", "longitude"],
          },
        },
      },
      required: ["startLatitude", "startLongitude", "stops"],
    },
  },
  {
    name: "recommend_activities",
    description:
      "Suggest structured experience categories and pacing guidelines matching traveler interests.",
    parameters: {
      type: "object",
      properties: {
        destination: { type: "string" },
        interests: { type: "array", items: { type: "string" } },
        travelers: { type: "number" },
      },
      required: ["destination", "interests"],
    },
  },
  {
    name: "generate_itinerary",
    description:
      "Build a date-aligned day-by-day itinerary frame distributing ordered stops across trip days.",
    parameters: {
      type: "object",
      properties: {
        startDate: { type: "string", description: "YYYY-MM-DD" },
        durationDays: { type: "number" },
        orderedStops: { type: "array", items: { type: "string" } },
      },
      required: ["startDate", "durationDays", "orderedStops"],
    },
  },
];

export async function executeAITool(
  name: string,
  args: Record<string, unknown>
): Promise<string> {
  try {
    switch (name) {
      case "search_destinations": {
        const query = String(args.query || "");
        const limit = typeof args.limit === "number" ? Math.min(args.limit, 8) : 5;
        const places = await searchPlacesExternal(query, limit);
        return JSON.stringify({ places });
      }

      case "get_place_details": {
        const placeName = String(args.placeName || "");
        const region = args.region ? String(args.region) : "";
        const places = await searchPlacesExternal(`${placeName} ${region}`.trim(), 3);
        return JSON.stringify({ details: places[0] ?? null, alternatives: places });
      }

      case "calculate_route": {
        const waypoints = Array.isArray(args.waypoints)
          ? (args.waypoints as { name?: string; latitude: number; longitude: number }[])
          : [];
        const profile =
          (args.profile as "driving-car" | "foot-walking" | "cycling-regular") ||
          "driving-car";
        const route = await calculateRouteExternal(waypoints, profile);
        return JSON.stringify({
          totalDistanceKm: route.totalDistanceKm,
          totalDurationMinutes: route.totalDurationMinutes,
          segments: route.segments,
          provider: route.provider,
        });
      }

      case "estimate_trip_budget": {
        const total = new Decimal(Number(args.totalBudget || 25000));
        const travelers = Math.max(1, Number(args.travelers || 1));
        const durationDays = Math.max(1, Number(args.durationDays || 3));
        const transportMode = String(args.transportMode || "car").toLowerCase();

        const transportRatio =
          transportMode === "flight" ? 0.34 : transportMode === "train" ? 0.2 : 0.25;
        const stayRatio = 0.34;
        const foodRatio = 0.2;
        const activityRatio = 0.14;
        const shoppingRatio = 1 - (transportRatio + stayRatio + foodRatio + activityRatio);

        const transport = total.mul(transportRatio).toDecimalPlaces(0);
        const accommodation = total.mul(stayRatio).toDecimalPlaces(0);
        const food = total.mul(foodRatio).toDecimalPlaces(0);
        const activities = total.mul(activityRatio).toDecimalPlaces(0);
        const shopping = total.mul(shoppingRatio * 0.6).toDecimalPlaces(0);
        const other = total
          .minus(transport)
          .minus(accommodation)
          .minus(food)
          .minus(activities)
          .minus(shopping)
          .toDecimalPlaces(0);

        const perPerson = total.div(travelers).toDecimalPlaces(2);
        const dailyBudget = total.div(durationDays).toDecimalPlaces(2);

        return JSON.stringify({
          currency: String(args.currency || "INR"),
          transport: transport.toNumber(),
          accommodation: accommodation.toNumber(),
          food: food.toNumber(),
          activities: activities.toNumber(),
          shopping: shopping.toNumber(),
          other: other.toNumber(),
          totalEstimated: total.toNumber(),
          perPerson: perPerson.toNumber(),
          dailyBudget: dailyBudget.toNumber(),
        });
      }

      case "optimize_trip_order": {
        const startLat = Number(args.startLatitude || 0);
        const startLng = Number(args.startLongitude || 0);
        const stops = Array.isArray(args.stops)
          ? ([...args.stops] as Array<{
              name: string;
              latitude: number;
              longitude: number;
              category?: string;
            }>)
          : [];

        const ordered: typeof stops = [];
        let curLat = startLat;
        let curLng = startLng;

        while (stops.length > 0) {
          let bestIdx = 0;
          let bestDist = Infinity;
          for (let i = 0; i < stops.length; i++) {
            const d = haversineKm(curLat, curLng, stops[i].latitude, stops[i].longitude);
            if (d < bestDist) {
              bestDist = d;
              bestIdx = i;
            }
          }
          const [next] = stops.splice(bestIdx, 1);
          ordered.push(next);
          curLat = next.latitude;
          curLng = next.longitude;
        }

        return JSON.stringify({ orderedStops: ordered });
      }

      case "recommend_activities": {
        const destination = String(args.destination || "");
        const interests = Array.isArray(args.interests)
          ? args.interests.map(String)
          : ["sightseeing", "local food"];

        return JSON.stringify({
          destination,
          recommendedMix: interests.map((interest) => ({
            interest,
            pacingNote: `Schedule 1-2 ${interest} highlights per day with buffer transit time.`,
          })),
        });
      }

      case "generate_itinerary": {
        const start = args.startDate ? new Date(String(args.startDate)) : new Date();
        const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
        const durationDays = Math.min(Math.max(1, Number(args.durationDays || 3)), 30);
        const stops = Array.isArray(args.orderedStops)
          ? args.orderedStops.map(String)
          : [];

        const days = Array.from({ length: durationDays }, (_, i) => {
          const dayDate = addDays(safeStart, i);
          const stopIndex =
            stops.length > 0
              ? Math.min(Math.floor((i / durationDays) * stops.length), stops.length - 1)
              : -1;
          return {
            dayNumber: i + 1,
            date: format(dayDate, "yyyy-MM-dd"),
            suggestedPrimaryStop: stopIndex >= 0 ? stops[stopIndex] : null,
          };
        });

        return JSON.stringify({ days });
      }

      default:
        return JSON.stringify({ error: `Unknown tool: ${name}` });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Tool execution failed";
    return JSON.stringify({ error: message });
  }
}
