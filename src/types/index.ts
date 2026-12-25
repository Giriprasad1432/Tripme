export type TripRole = "OWNER" | "EDITOR" | "VIEWER";

export type ExpenseCategory =
  | "TRANSPORT"
  | "ACCOMMODATION"
  | "FOOD"
  | "ACTIVITIES"
  | "SHOPPING"
  | "OTHER";

export type TransportMode = "car" | "train" | "flight" | "bus" | "bike" | "mixed";

export interface PlaceCandidate {
  name: string;
  displayName: string;
  latitude: number;
  longitude: number;
  category: string;
  country?: string;
  state?: string;
  source: "nominatim" | "openrouteservice" | "curated";
}

export interface RouteSegment {
  fromIndex: number;
  toIndex: number;
  fromName: string;
  toName: string;
  distanceKm: number;
  durationMinutes: number;
}

export interface CalculatedRoute {
  totalDistanceKm: number;
  totalDurationMinutes: number;
  geometry: [number, number][]; // [lat, lng] pairs for Leaflet
  segments: RouteSegment[];
  provider: "openrouteservice" | "osrm";
}

export interface AIItineraryActivity {
  title: string;
  description: string;
  type: "sightseeing" | "food" | "adventure" | "stay" | "transport" | "relaxation" | "shopping";
  startTime: string;
  durationMinutes: number;
  estimatedCost: number;
  locationName: string;
}

export interface AIItineraryDay {
  dayNumber: number;
  date: string;
  title: string;
  notes?: string;
  activities: AIItineraryActivity[];
}

export interface AIBudgetBreakdown {
  transport: number;
  accommodation: number;
  food: number;
  activities: number;
  shopping: number;
  other: number;
  totalEstimated: number;
  perPerson: number;
}

export interface AIGeneratedPlan {
  title: string;
  overview: string;
  startingLocation: string;
  destination: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  travelers: number;
  budget: number;
  currency: string;
  transportMode: string;
  interests: string[];
  destinations: {
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    category: string;
    notes?: string;
  }[];
  days: AIItineraryDay[];
  budgetBreakdown: AIBudgetBreakdown;
  routeSummary?: {
    totalDistanceKm: number;
    totalDurationMinutes: number;
    provider: string;
  };
  accommodationSuggestions: {
    name: string;
    area: string;
    priceRangePerNight: string;
    style: string;
  }[];
  foodRecommendations?: {
    name: string;
    area: string;
    specialty: string;
    estimatedCostPerPerson?: string;
  }[];
  transportationSuggestions?: string[];
  travelTips: string[];
}

export interface ExploreDestination {
  id: string;
  name: string;
  location: string;
  country: string;
  category: "nature" | "beaches" | "mountains" | "adventure" | "culture";
  description: string;
  highlights: string[];
  bestTime: string;
  estimatedBudgetInr: number;
  recommendedDays: number;
  latitude: number;
  longitude: number;
  imageUrl: string;
  imageAttribution: string;
  trending?: boolean;
}
