import type { PlaceCandidate } from "@/types";

interface NominatimItem {
  display_name: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: {
    country?: string;
    state?: string;
    city?: string;
    town?: string;
  };
}

interface ORSFeature {
  geometry?: { coordinates: [number, number] };
  properties?: {
    name?: string;
    label?: string;
    layer?: string;
    country?: string;
    region?: string;
  };
}

export async function searchPlacesExternal(
  query: string,
  limit = 6
): Promise<PlaceCandidate[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const orsKey = process.env.OPENROUTESERVICE_API_KEY;

  if (orsKey) {
    try {
      const url = new URL("https://api.openrouteservice.org/geocode/search");
      url.searchParams.set("api_key", orsKey);
      url.searchParams.set("text", trimmed);
      url.searchParams.set("size", String(limit));

      const res = await fetch(url.toString(), {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(12_000),
        next: { revalidate: 300 },
      });

      if (res.ok) {
        const data = (await res.json()) as { features?: ORSFeature[] };
        const items = (data.features ?? [])
          .filter((f) => f.geometry?.coordinates?.length === 2)
          .map((f): PlaceCandidate => {
            const [lng, lat] = f.geometry!.coordinates;
            return {
              name: f.properties?.name || trimmed,
              displayName: f.properties?.label || f.properties?.name || trimmed,
              latitude: lat,
              longitude: lng,
              category: f.properties?.layer || "place",
              country: f.properties?.country,
              state: f.properties?.region,
              source: "openrouteservice",
            };
          });
        if (items.length > 0) return items;
      }
    } catch {
      // Fall through to Nominatim
    }
  }

  const nominatimUrl = new URL("https://nominatim.openstreetmap.org/search");
  nominatimUrl.searchParams.set("q", trimmed);
  nominatimUrl.searchParams.set("format", "jsonv2");
  nominatimUrl.searchParams.set("addressdetails", "1");
  nominatimUrl.searchParams.set("limit", String(limit));

  const res = await fetch(nominatimUrl.toString(), {
    headers: {
      "User-Agent": "TripMeTravelPlanner/1.0 (https://tripme.app)",
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(12_000),
    next: { revalidate: 300 },
  });

  if (!res.ok) {
    throw new Error(`Geocoding service responded with status ${res.status}`);
  }

  const raw = (await res.json()) as NominatimItem[];
  return raw.map((item) => ({
    name: item.name || item.display_name.split(",")[0].trim(),
    displayName: item.display_name,
    latitude: Number.parseFloat(item.lat),
    longitude: Number.parseFloat(item.lon),
    category: item.type || item.class || "place",
    country: item.address?.country,
    state: item.address?.state,
    source: "nominatim",
  }));
}
