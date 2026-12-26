import type { CalculatedRoute, RouteSegment } from "@/types";

export interface RouteWaypointInput {
  name?: string;
  latitude: number;
  longitude: number;
}

export type RouteProfile = "driving-car" | "foot-walking" | "cycling-regular";

interface ORSDirectionsResponse {
  features?: Array<{
    geometry?: {
      coordinates: [number, number][];
    };
    properties?: {
      summary?: {
        distance: number; // meters
        duration: number; // seconds
      };
      segments?: Array<{
        distance: number;
        duration: number;
      }>;
    };
  }>;
}

interface OSRMResponse {
  code?: string;
  routes?: Array<{
    distance: number; // meters
    duration: number; // seconds
    geometry: {
      coordinates: [number, number][];
    };
    legs: Array<{
      distance: number;
      duration: number;
    }>;
  }>;
}

export async function calculateRouteExternal(
  waypoints: RouteWaypointInput[],
  profile: RouteProfile = "driving-car"
): Promise<CalculatedRoute> {
  if (waypoints.length < 2) {
    throw new Error("At least two waypoints are required to calculate a route.");
  }

  const coordinates = waypoints.map((wp) => [wp.longitude, wp.latitude]);
  const orsKey = process.env.OPENROUTESERVICE_API_KEY;

  if (orsKey) {
    try {
      const res = await fetch(
        `https://api.openrouteservice.org/v2/directions/${profile}/geojson`,
        {
          method: "POST",
          headers: {
            Authorization: orsKey,
            "Content-Type": "application/json",
            Accept: "application/json, application/geo+json",
          },
          body: JSON.stringify({ coordinates }),
          signal: AbortSignal.timeout(12_000),
        }
      );

      if (res.ok) {
        const data = (await res.json()) as ORSDirectionsResponse;
        const feature = data.features?.[0];
        if (feature?.geometry?.coordinates && feature.properties?.summary) {
          const geometry: [number, number][] = feature.geometry.coordinates.map(
            ([lng, lat]) => [lat, lng]
          );
          const segments: RouteSegment[] = (feature.properties.segments ?? []).map(
            (seg, idx) => ({
              fromIndex: idx,
              toIndex: idx + 1,
              fromName: waypoints[idx]?.name || `Stop ${idx + 1}`,
              toName: waypoints[idx + 1]?.name || `Stop ${idx + 2}`,
              distanceKm: Number((seg.distance / 1000).toFixed(1)),
              durationMinutes: Math.round(seg.duration / 60),
            })
          );

          return {
            totalDistanceKm: Number(
              (feature.properties.summary.distance / 1000).toFixed(1)
            ),
            totalDurationMinutes: Math.round(
              feature.properties.summary.duration / 60
            ),
            geometry,
            segments,
            provider: "openrouteservice",
          };
        }
      }
    } catch {
      // Fallback to public OSRM routing
    }
  }

  const osrmProfile =
    profile === "foot-walking"
      ? "foot"
      : profile === "cycling-regular"
      ? "bike"
      : "driving";

  const coordString = waypoints
    .map((wp) => `${wp.longitude},${wp.latitude}`)
    .join(";");

  const osrmUrl = `https://router.project-osrm.org/route/v1/${osrmProfile}/${coordString}?overview=full&geometries=geojson`;

  const res = await fetch(osrmUrl, {
    headers: {
      "User-Agent": "TripMeTravelPlanner/1.0",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(12_000),
  });

  if (!res.ok) {
    throw new Error(
      `Routing service unavailable (HTTP ${res.status}). Check OPENROUTESERVICE_API_KEY or network connectivity.`
    );
  }

  const data = (await res.json()) as OSRMResponse;
  const route = data.routes?.[0];
  if (!route) {
    throw new Error("No drivable route found between the selected waypoints.");
  }

  const geometry: [number, number][] = route.geometry.coordinates.map(
    ([lng, lat]) => [lat, lng]
  );

  const segments: RouteSegment[] = route.legs.map((leg, idx) => ({
    fromIndex: idx,
    toIndex: idx + 1,
    fromName: waypoints[idx]?.name || `Stop ${idx + 1}`,
    toName: waypoints[idx + 1]?.name || `Stop ${idx + 2}`,
    distanceKm: Number((leg.distance / 1000).toFixed(1)),
    durationMinutes: Math.round(leg.duration / 60),
  }));

  return {
    totalDistanceKm: Number((route.distance / 1000).toFixed(1)),
    totalDurationMinutes: Math.round(route.duration / 60),
    geometry,
    segments,
    provider: "osrm",
  };
}
