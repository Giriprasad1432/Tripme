import { z } from "zod";

export const createTripSchema = z.object({
  title: z.string().min(2, "Trip title must be at least 2 characters").max(120),
  startingLocation: z.string().max(120).optional().nullable(),
  destination: z.string().min(2, "Destination is required").max(120),
  startDate: z.coerce.date(),
  endDate: z.coerce.date(),
  budget: z.coerce.number().min(0, "Budget cannot be negative").max(100000000),
  currency: z.string().min(3).max(5).default("INR"),
  travelers: z.coerce.number().int().min(1).max(100).default(1),
  transportMode: z.string().min(2).max(40).default("car"),
  description: z.string().max(2000).optional().nullable(),
  coverImage: z.string().optional().nullable(),
  preferences: z
    .object({
      interests: z.array(z.string()).optional(),
      accommodationStyle: z.string().max(120).optional(),
      pace: z.enum(["relaxed", "balanced", "packed"]).optional(),
      dietaryNotes: z.string().max(200).optional(),
    })
    .optional()
    .nullable(),
  destinations: z
    .array(
      z.object({
        name: z.string().min(1).max(160),
        address: z.string().max(300).optional().nullable(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        category: z.string().default("attraction"),
        orderIndex: z.number().int().min(0).default(0),
        notes: z.string().max(1000).optional().nullable(),
      })
    )
    .optional(),
  days: z
    .array(
      z.object({
        dayNumber: z.number().int().min(1),
        date: z.coerce.date(),
        title: z.string().max(160).optional().nullable(),
        notes: z.string().max(2000).optional().nullable(),
        activities: z
          .array(
            z.object({
              title: z.string().min(1).max(160),
              description: z.string().max(2000).optional().nullable(),
              type: z.string().default("sightseeing"),
              startTime: z.string().max(30).optional().nullable(),
              duration: z.number().int().min(0).max(1440).optional().nullable(),
              estimatedCost: z.coerce.number().min(0).default(0),
              orderIndex: z.number().int().min(0).default(0),
              destinationName: z.string().optional().nullable(),
            })
          )
          .optional(),
      })
    )
    .optional(),
});

export const updateTripSchema = z.object({
  title: z.string().min(2).max(120).optional(),
  startingLocation: z.string().max(120).optional().nullable(),
  destination: z.string().min(2).max(120).optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  budget: z.coerce.number().min(0).max(100000000).optional(),
  currency: z.string().min(3).max(5).optional(),
  travelers: z.coerce.number().int().min(1).max(100).optional(),
  transportMode: z.string().min(2).max(40).optional(),
  description: z.string().max(2000).optional().nullable(),
  coverImage: z.string().optional().nullable(),
  preferences: z
    .object({
      interests: z.array(z.string()).optional(),
      accommodationStyle: z.string().max(120).optional(),
      pace: z.enum(["relaxed", "balanced", "packed"]).optional(),
      dietaryNotes: z.string().max(200).optional(),
    })
    .optional()
    .nullable(),
  destinationOrder: z
    .array(
      z.object({
        id: z.string(),
        orderIndex: z.number().int().min(0),
      })
    )
    .optional(),
});

export const createDaySchema = z.object({
  dayNumber: z.coerce.number().int().min(1).max(90),
  date: z.coerce.date(),
  title: z.string().max(160).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

export const createActivitySchema = z.object({
  dayId: z.string().min(1),
  destinationId: z.string().optional().nullable(),
  title: z.string().min(1, "Activity title is required").max(160),
  description: z.string().max(2000).optional().nullable(),
  type: z.string().default("sightseeing"),
  startTime: z.string().max(30).optional().nullable(),
  duration: z.coerce.number().int().min(0).max(1440).optional().nullable(),
  estimatedCost: z.coerce.number().min(0).default(0),
  orderIndex: z.coerce.number().int().min(0).default(0),
});

export const updateActivitySchema = z.object({
  dayId: z.string().optional(),
  destinationId: z.string().optional().nullable(),
  title: z.string().min(1).max(160).optional(),
  description: z.string().max(2000).optional().nullable(),
  type: z.string().optional(),
  startTime: z.string().max(30).optional().nullable(),
  duration: z.coerce.number().int().min(0).max(1440).optional().nullable(),
  estimatedCost: z.coerce.number().min(0).optional(),
  orderIndex: z.coerce.number().int().min(0).optional(),
});

export const createDestinationSchema = z.object({
  name: z.string().min(1).max(160),
  address: z.string().max(300).optional().nullable(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  category: z.string().default("attraction"),
  orderIndex: z.number().int().min(0).optional(),
  notes: z.string().max(1000).optional().nullable(),
});

export const reorderActivitiesSchema = z.object({
  dayId: z.string().min(1),
  orderedActivityIds: z.array(z.string().min(1)).min(1).max(100),
});
