import { create } from "zustand";
import type { CalculatedRoute } from "@/types";

interface TripWorkspaceState {
  selectedDayId: string | null;
  selectedDestinationId: string | null;
  activeTab: "overview" | "itinerary" | "map" | "budget" | "discover" | "travelers";
  route: CalculatedRoute | null;
  routeError: string | null;
  isCalculatingRoute: boolean;
  setSelectedDayId: (dayId: string | null) => void;
  setSelectedDestinationId: (destId: string | null) => void;
  setActiveTab: (
    tab: "overview" | "itinerary" | "map" | "budget" | "discover" | "travelers"
  ) => void;
  setRoute: (route: CalculatedRoute | null) => void;
  setRouteError: (error: string | null) => void;
  setIsCalculatingRoute: (loading: boolean) => void;
}

export const useTripWorkspaceStore = create<TripWorkspaceState>((set) => ({
  selectedDayId: null,
  selectedDestinationId: null,
  activeTab: "itinerary",
  route: null,
  routeError: null,
  isCalculatingRoute: false,
  setSelectedDayId: (selectedDayId) => set({ selectedDayId }),
  setSelectedDestinationId: (selectedDestinationId) => set({ selectedDestinationId }),
  setActiveTab: (activeTab) => set({ activeTab }),
  setRoute: (route) => set({ route }),
  setRouteError: (routeError) => set({ routeError }),
  setIsCalculatingRoute: (isCalculatingRoute) => set({ isCalculatingRoute }),
}));
