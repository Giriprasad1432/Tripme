import { z } from "zod";

export const aiPlanRequestSchema = z.object({
  prompt: z.string().min(5, "Please describe your trip in a bit more detail").max(2000),
  conversationId: z.string().optional(),
  startingLocation: z.string().max(120).optional(),
  destination: z.string().max(120).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  durationDays: z.coerce.number().int().min(1).max(30).optional(),
  travelers: z.coerce.number().int().min(1).max(50).optional(),
  budget: z.coerce.number().min(0).optional(),
  currency: z.string().default("INR"),
  transportMode: z.string().optional(),
  interests: z.array(z.string()).optional(),
  accommodationStyle: z.string().optional(),
});

export const aiChatRequestSchema = z.object({
  conversationId: z.string().optional(),
  message: z.string().min(1, "Message cannot be empty").max(2000),
  tripId: z.string().optional(),
});

export const aiRegenerateRequestSchema = z.object({
  conversationId: z.string().min(1),
  feedback: z.string().max(1500).optional(),
});

export const aiGeneratedPlanSchema = z.object({
  title: z.string().min(2),
  overview: z.string().min(10),
  startingLocation: z.string().min(1),
  destination: z.string().min(1),
  startDate: z.string(),
  endDate: z.string(),
  durationDays: z.number().int().min(1).max(30),
  travelers: z.number().int().min(1).max(100),
  budget: z.number().min(0),
  currency: z.string().min(3).max(5),
  transportMode: z.string(),
  interests: z.array(z.string()),
  destinations: z
    .array(
      z.object({
        name: z.string().min(1),
        address: z.string(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        category: z.string(),
        notes: z.string().optional(),
      })
    )
    .min(1),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().min(1),
        date: z.string(),
        title: z.string().min(1),
        notes: z.string().optional(),
        activities: z.array(
          z.object({
            title: z.string().min(1),
            description: z.string(),
            type: z.enum([
              "sightseeing",
              "food",
              "adventure",
              "stay",
              "transport",
              "relaxation",
              "shopping",
            ]),
            startTime: z.string(),
            durationMinutes: z.number().int().min(5).max(1440),
            estimatedCost: z.number().min(0),
            locationName: z.string(),
          })
        ),
      })
    )
    .min(1),
  budgetBreakdown: z.object({
    transport: z.number().min(0),
    accommodation: z.number().min(0),
    food: z.number().min(0),
    activities: z.number().min(0),
    shopping: z.number().min(0),
    other: z.number().min(0),
    totalEstimated: z.number().min(0),
    perPerson: z.number().min(0),
  }),
  routeSummary: z
    .object({
      totalDistanceKm: z.number().min(0),
      totalDurationMinutes: z.number().min(0),
      provider: z.string(),
    })
    .optional(),
  accommodationSuggestions: z.array(
    z.object({
      name: z.string(),
      area: z.string(),
      priceRangePerNight: z.string(),
      style: z.string(),
    })
  ),
  foodRecommendations: z
    .array(
      z.object({
        name: z.string(),
        area: z.string(),
        specialty: z.string(),
        estimatedCostPerPerson: z.string().optional(),
      })
    )
    .optional()
    .default([]),
  transportationSuggestions: z.array(z.string()).optional().default([]),
  travelTips: z.array(z.string()),
});
