import { NextResponse } from "next/server";
import { routeCalculateSchema } from "@/lib/validators/collaboration";
import { calculateRouteExternal } from "@/lib/maps/routing";
import { checkRateLimit, createRateLimitResponse } from "@/lib/security/rate-limit";

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = checkRateLimit(`routes:${ip}`, 30, 60_000);
  if (!limit.allowed) {
    return createRateLimitResponse(limit);
  }
  try {
    const body = await request.json();
    const parsed = routeCalculateSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid waypoints", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const route = await calculateRouteExternal(
      parsed.data.waypoints,
      parsed.data.profile
    );
    return NextResponse.json({ route });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Route calculation failed.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
