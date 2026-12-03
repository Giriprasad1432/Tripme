import { z } from "zod";

export const tripRoleEnum = z.enum(["OWNER", "EDITOR", "VIEWER"]);

export const createInvitationSchema = z.object({
  tripId: z.string().min(1),
  email: z.string().email("Please enter a valid email address"),
  role: z.enum(["EDITOR", "VIEWER"]).default("EDITOR"),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(["EDITOR", "VIEWER"]),
});

export const routeCalculateSchema = z.object({
  waypoints: z
    .array(
      z.object({
        name: z.string().optional(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
      })
    )
    .min(2, "At least two waypoints are required to calculate a route")
    .max(25),
  profile: z.enum(["driving-car", "foot-walking", "cycling-regular"]).default("driving-car"),
});
