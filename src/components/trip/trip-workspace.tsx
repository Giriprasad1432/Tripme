"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, addDays } from "date-fns";
import {
  MapPin,
  Calendar,
  Users,
  Wallet,
  Plus,
  Trash2,
  GripVertical,
  ArrowUp,
  ArrowDown,
  Search,
  Sparkles,
  Route,
  Compass,
  Clock,
  Pencil,
  Send,
  Loader2,
  ExternalLink,
  AlertCircle,
  Download,
  Save,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { BudgetManager } from "@/components/budget/budget-manager";
import {
  TripTravelersPanel,
  type TripMemberView,
  type TripInvitationView,
} from "@/components/collaboration/trip-travelers-panel";
import { useTripWorkspaceStore } from "@/store/trip-workspace-store";
import { formatCurrency } from "@/lib/utils/money";
import { triggerFileDownload } from "@/lib/utils/export-itinerary";
import { EXPLORE_DESTINATIONS } from "@/features/destinations/catalog";
import type { PlaceCandidate, TripRole } from "@/types";

const TripMap = dynamic(
  () => import("@/components/map/trip-map").then((mod) => mod.TripMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[460px] w-full items-center justify-center rounded-2xl border border-forest/10 bg-cream-200 text-sm text-ink-muted lg:h-full">
        Loading interactive map...
      </div>
    ),
  }
);

interface ActivityView {
  id: string;
  dayId: string;
  destinationId: string | null;
  title: string;
  description: string | null;
  type: string;
  startTime: string | null;
  duration: number | null;
  estimatedCost: number;
  orderIndex: number;
}

interface DayView {
  id: string;
  tripId: string;
  date: string;
  dayNumber: number;
  title: string | null;
  notes: string | null;
  activities: ActivityView[];
}

interface DestinationView {
  id: string;
  tripId: string;
  name: string;
  address: string | null;
  latitude: number;
  longitude: number;
  category: string;
  orderIndex: number;
  notes: string | null;
}

interface TripDetailResponse {
  trip: {
    id: string;
    title: string;
    startingLocation: string | null;
    destination: string;
    startDate: string;
    endDate: string;
    budget: number;
    currency: string;
    travelers: number;
    transportMode: string;
    description: string | null;
    userRole: TripRole;
    destinations: DestinationView[];
    days: DayView[];
    members: TripMemberView[];
    invitations: TripInvitationView[];
    expenses: Array<{ id: string; amount: number }>;
  };
}

export function TripWorkspace({ tripId }: { tripId: string }) {
  const queryClient = useQueryClient();
  const {
    selectedDayId,
    selectedDestinationId,
    activeTab,
    route,
    routeError,
    isCalculatingRoute,
    setSelectedDayId,
    setSelectedDestinationId,
    setActiveTab,
    setRoute,
    setRouteError,
    setIsCalculatingRoute,
  } = useTripWorkspaceStore();

  // Dialog & search states
  const [addStopOpen, setAddStopOpen] = useState(false);
  const [stopQuery, setStopQuery] = useState("");
  const [stopResults, setStopResults] = useState<PlaceCandidate[]>([]);
  const [searchingStop, setSearchingStop] = useState(false);
  const [draggedStopId, setDraggedStopId] = useState<string | null>(null);

  const [activityDialogOpen, setActivityDialogOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityView | null>(null);
  const [actTitle, setActTitle] = useState("");
  const [actDesc, setActDesc] = useState("");
  const [actType, setActType] = useState("sightseeing");
  const [actTime, setActTime] = useState("09:00 AM");
  const [actDuration, setActDuration] = useState("90");
  const [actCost, setActCost] = useState("0");

  const [editTripOpen, setEditTripOpen] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editTravelers, setEditTravelers] = useState("1");
  const [editBudget, setEditBudget] = useState("0");
  const [editDesc, setEditDesc] = useState("");

  // Right-panel AI assistant
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Day notes editor
  const [dayNotesDraft, setDayNotesDraft] = useState("");
  const [notesSavedBanner, setNotesSavedBanner] = useState(false);

  const { data, isLoading, error } = useQuery<TripDetailResponse>({
    queryKey: ["trip", tripId],
    queryFn: async () => {
      const res = await fetch(`/api/trips/${tripId}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to load trip");
      }
      return res.json();
    },
  });

  const trip = data?.trip;
  const canEdit = trip?.userRole === "OWNER" || trip?.userRole === "EDITOR";
  const currentDay = trip?.days.find((d) => d.id === selectedDayId) ?? trip?.days[0];

  useEffect(() => {
    setDayNotesDraft(currentDay?.notes ?? "");
    setNotesSavedBanner(false);
  }, [currentDay?.id, currentDay?.notes]);

  const saveDayNotesMutation = useMutation({
    mutationFn: async () => {
      if (!currentDay) return;
      const res = await fetch(`/api/trips/${tripId}/days`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayId: currentDay.id,
          notes: dayNotesDraft,
        }),
      });
      if (!res.ok) throw new Error("Failed to save day notes");
      return res.json();
    },
    onSuccess: () => {
      setNotesSavedBanner(true);
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  // Select Day 1 automatically
  useEffect(() => {
    if (trip?.days?.length && (!selectedDayId || !trip.days.some((d) => d.id === selectedDayId))) {
      setSelectedDayId(trip.days[0].id);
    }
  }, [trip, selectedDayId, setSelectedDayId]);

  // Recalculate real road route whenever destinations change
  const stopCoordinatesKey = useMemo(
    () =>
      (trip?.destinations ?? [])
        .map((d) => `${d.id}:${d.latitude},${d.longitude}`)
        .join("|"),
    [trip?.destinations]
  );

  useEffect(() => {
    const stops = trip?.destinations ?? [];
    if (stops.length < 2) {
      setRoute(null);
      setRouteError(null);
      return;
    }

    let cancelled = false;
    setIsCalculatingRoute(true);
    setRouteError(null);

    const profile =
      trip?.transportMode === "bike"
        ? "cycling-regular"
        : "driving-car";

    fetch("/api/routes/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        waypoints: stops.map((s) => ({
          name: s.name,
          latitude: s.latitude,
          longitude: s.longitude,
        })),
        profile,
      }),
    })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error || "Route unavailable");
        return json.route;
      })
      .then((calculated) => {
        if (!cancelled) setRoute(calculated);
      })
      .catch((err: Error) => {
        if (!cancelled) {
          setRoute(null);
          setRouteError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) setIsCalculatingRoute(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stopCoordinatesKey, trip?.transportMode]);

  async function handleSearchPlaces() {
    if (stopQuery.trim().length < 2) return;
    setSearchingStop(true);
    try {
      const res = await fetch(
        `/api/places/search?q=${encodeURIComponent(stopQuery.trim())}&limit=6`
      );
      if (res.ok) {
        const json = await res.json();
        setStopResults(json.places ?? []);
      }
    } finally {
      setSearchingStop(false);
    }
  }

  const addStopMutation = useMutation({
    mutationFn: async (place: {
      name: string;
      address?: string;
      latitude: number;
      longitude: number;
      category?: string;
    }) => {
      const res = await fetch(`/api/trips/${tripId}/destinations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: place.name,
          address: place.address ?? null,
          latitude: place.latitude,
          longitude: place.longitude,
          category: place.category ?? "attraction",
        }),
      });
      if (!res.ok) throw new Error("Failed to add stop");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
      setAddStopOpen(false);
      setStopQuery("");
      setStopResults([]);
    },
  });

  const removeStopMutation = useMutation({
    mutationFn: async (destId: string) => {
      const res = await fetch(`/api/trips/${tripId}/destinations/${destId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove stop");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  const reorderStopsMutation = useMutation({
    mutationFn: async (orderedIds: string[]) => {
      const res = await fetch(`/api/trips/${tripId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationOrder: orderedIds.map((id, idx) => ({ id, orderIndex: idx })),
        }),
      });
      if (!res.ok) throw new Error("Failed to reorder stops");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  function moveStop(index: number, direction: -1 | 1) {
    if (!trip) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= trip.destinations.length) return;
    const copy = [...trip.destinations];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    reorderStopsMutation.mutate(copy.map((d) => d.id));
  }

  function handleDropStop(targetId: string) {
    if (!trip || !draggedStopId || draggedStopId === targetId) return;
    const fromIdx = trip.destinations.findIndex((d) => d.id === draggedStopId);
    const toIdx = trip.destinations.findIndex((d) => d.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const copy = [...trip.destinations];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    setDraggedStopId(null);
    reorderStopsMutation.mutate(copy.map((d) => d.id));
  }

  const addDayMutation = useMutation({
    mutationFn: async () => {
      if (!trip) return;
      const nextNum = trip.days.length + 1;
      const baseDate = trip.days.length
        ? addDays(new Date(trip.days[trip.days.length - 1].date), 1)
        : new Date(trip.startDate);
      const res = await fetch(`/api/trips/${tripId}/days`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayNumber: nextNum,
          date: baseDate.toISOString(),
          title: `Day ${nextNum}`,
        }),
      });
      if (!res.ok) throw new Error("Failed to add day");
      return res.json();
    },
    onSuccess: (json) => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
      if (json?.day?.id) setSelectedDayId(json.day.id);
    },
  });

  const saveActivityMutation = useMutation({
    mutationFn: async () => {
      if (!selectedDayId) throw new Error("Select a day first");
      const url = editingActivity
        ? `/api/activities/${editingActivity.id}`
        : `/api/trips/${tripId}/activities`;
      const method = editingActivity ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingActivity ? {} : { dayId: selectedDayId }),
          title: actTitle,
          description: actDesc || null,
          type: actType,
          startTime: actTime || null,
          duration: Number(actDuration) || null,
          estimatedCost: Number(actCost) || 0,
        }),
      });
      if (!res.ok) throw new Error("Failed to save activity");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
      setActivityDialogOpen(false);
      setEditingActivity(null);
    },
  });

  const deleteActivityMutation = useMutation({
    mutationFn: async (activityId: string) => {
      const res = await fetch(`/api/activities/${activityId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to delete activity");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  const reorderActivitiesMutation = useMutation({
    mutationFn: async ({
      dayId,
      orderedActivityIds,
    }: {
      dayId: string;
      orderedActivityIds: string[];
    }) => {
      const res = await fetch(`/api/trips/${tripId}/activities/reorder`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayId, orderedActivityIds }),
      });
      if (!res.ok) throw new Error("Failed to reorder activities");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  function moveActivity(day: DayView, index: number, direction: -1 | 1) {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= day.activities.length) return;
    const copy = [...day.activities];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    reorderActivitiesMutation.mutate({
      dayId: day.id,
      orderedActivityIds: copy.map((a) => a.id),
    });
  }

  const updateTripMetaMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/trips/${tripId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editTitle,
          startDate: editStartDate,
          endDate: editEndDate,
          travelers: Number(editTravelers),
          budget: Number(editBudget),
          description: editDesc,
        }),
      });
      if (!res.ok) throw new Error("Failed to update trip");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
      setEditTripOpen(false);
    },
  });

  async function handleAskWorkspaceAI(e: React.FormEvent) {
    e.preventDefault();
    if (!aiQuestion.trim() || !trip) return;
    setAiLoading(true);
    setAiReply(null);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tripId: trip.id,
          message: `Trip context: ${trip.title} to ${trip.destination} (${trip.travelers} travelers, budget ${trip.budget} ${trip.currency}). Question: ${aiQuestion}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAiReply(json.error || "Unable to reach AI assistant.");
      } else {
        setAiReply(
          json.result?.needsClarification
            ? json.result.question
            : json.result?.assistantSummary || "Suggestion ready."
        );
      }
    } catch {
      setAiReply("Network error contacting AI assistant.");
    } finally {
      setAiLoading(false);
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20 w-full rounded-2xl" />
        <div className="grid gap-4 lg:grid-cols-12">
          <Skeleton className="h-[520px] lg:col-span-4" />
          <Skeleton className="h-[520px] lg:col-span-5" />
          <Skeleton className="h-[520px] lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (error || !trip) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-destructive" />
        <h2 className="mt-3 font-heading text-xl font-bold text-ink">
          Unable to load trip workspace
        </h2>
        <p className="mt-1 text-sm text-ink-muted">
          {(error as Error)?.message || "Trip not found or access denied."}
        </p>
        <Button asChild className="mt-5">
          <Link href="/trips">Back to My Trips</Link>
        </Button>
      </Card>
    );
  }

  const totalSpent = trip.expenses.reduce((s, e) => s + e.amount, 0);

  function handleExportTripMarkdown() {
    if (!trip) return;
    const lines: string[] = [
      `# ${trip.title}`,
      "",
      `**Route:** ${
        trip.startingLocation
          ? `${trip.startingLocation} → ${trip.destination}`
          : trip.destination
      }`,
      `**Dates:** ${format(new Date(trip.startDate), "yyyy-MM-dd")} to ${format(
        new Date(trip.endDate),
        "yyyy-MM-dd"
      )}`,
      `**Travelers:** ${trip.travelers} • **Budget:** ${formatCurrency(
        trip.budget,
        trip.currency
      )}`,
      "",
    ];
    if (trip.description) {
      lines.push("## Overview", trip.description, "");
    }
    if (trip.destinations.length > 0) {
      lines.push(
        "## Route Stops",
        ...trip.destinations.map((d, idx) => `${idx + 1}. **${d.name}** (${d.category})`),
        ""
      );
    }
    lines.push("## Day-by-Day Itinerary");
    for (const d of trip.days) {
      lines.push(
        "",
        `### Day ${d.dayNumber}: ${d.title || `Day ${d.dayNumber}`} (${format(
          new Date(d.date),
          "yyyy-MM-dd"
        )})`
      );
      if (d.notes) lines.push(`> ${d.notes}`);
      for (const act of d.activities) {
        lines.push(
          `- ${act.startTime ? `**${act.startTime}** — ` : ""}**${
            act.title
          }** (${act.type}, est. ${formatCurrency(act.estimatedCost, trip.currency)})${
            act.description ? `: ${act.description}` : ""
          }`
        );
      }
    }
    const slug = trip.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    triggerFileDownload(
      lines.join("\n"),
      `${slug || "tripme-trip"}.md`,
      "text/markdown;charset=utf-8"
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Workspace Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-forest/10 bg-white p-5 shadow-soft lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="default">{trip.userRole}</Badge>
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              <Calendar className="h-3.5 w-3.5 text-ocean" />
              {format(new Date(trip.startDate), "MMM d")} –{" "}
              {format(new Date(trip.endDate), "MMM d, yyyy")}
            </span>
            <span className="flex items-center gap-1 text-xs text-ink-muted">
              <Users className="h-3.5 w-3.5 text-forest" />
              {trip.travelers} travelers
            </span>
            <span className="flex items-center gap-1 text-xs font-semibold text-forest">
              <Wallet className="h-3.5 w-3.5" />
              {formatCurrency(totalSpent, trip.currency)} /{" "}
              {formatCurrency(trip.budget, trip.currency)}
            </span>
          </div>
          <h1 className="mt-2 font-heading text-2xl font-bold text-ink sm:text-3xl">
            {trip.title}
          </h1>
          <p className="text-xs text-ink-muted">
            {trip.startingLocation
              ? `${trip.startingLocation} → ${trip.destination}`
              : trip.destination}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleExportTripMarkdown}>
            <Download className="h-3.5 w-3.5" />
            Export
          </Button>
          {canEdit && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setEditTitle(trip.title);
                setEditStartDate(format(new Date(trip.startDate), "yyyy-MM-dd"));
                setEditEndDate(format(new Date(trip.endDate), "yyyy-MM-dd"));
                setEditTravelers(String(trip.travelers));
                setEditBudget(String(trip.budget));
                setEditDesc(trip.description || "");
                setEditTripOpen(true);
              }}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit Details
            </Button>
          )}
          <Button size="sm" variant="outline" asChild>
            <Link href={`/trips/${trip.id}/budget`}>
              <Wallet className="h-3.5 w-3.5" />
              Full Budget Page
              <ExternalLink className="h-3 w-3" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Workspace Tabs */}
      <Tabs
        value={activeTab}
        onValueChange={(v) =>
          setActiveTab(
            v as "overview" | "itinerary" | "map" | "budget" | "discover" | "travelers"
          )
        }
      >
        <TabsList className="flex h-auto w-full flex-wrap gap-1 bg-cream-200/80 p-1">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="itinerary">Itinerary</TabsTrigger>
          <TabsTrigger value="map">Map</TabsTrigger>
          <TabsTrigger value="budget">Budget</TabsTrigger>
          <TabsTrigger value="discover">Discover</TabsTrigger>
          <TabsTrigger value="travelers">Travelers ({trip.members.length})</TabsTrigger>
        </TabsList>

        {/* OVERVIEW / ITINERARY THREE-PANEL WORKSPACE */}
        {(activeTab === "overview" || activeTab === "itinerary") && (
          <div className="mt-4 grid gap-4 lg:grid-cols-12">
            {/* LEFT PANEL: Days, Stops (with Drag & Drop), Activities */}
            <div className="space-y-4 lg:col-span-4">
              {activeTab === "overview" && trip.description && (
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">Trip Overview</CardTitle>
                  </CardHeader>
                  <CardContent className="text-xs leading-relaxed text-ink-muted">
                    {trip.description}
                  </CardContent>
                </Card>
              )}

              {/* Destination Stops */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <MapPin className="h-4 w-4 text-forest" />
                    Route Stops ({trip.destinations.length})
                  </CardTitle>
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAddStopOpen(true)}
                      className="h-8 px-2.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Stop
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-2">
                  {trip.destinations.length === 0 ? (
                    <p className="text-xs text-ink-muted">
                      Add stops to calculate real driving routes and display pins on the map.
                    </p>
                  ) : (
                    trip.destinations.map((stop, idx) => (
                      <div
                        key={stop.id}
                        draggable={canEdit}
                        onDragStart={() => setDraggedStopId(stop.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => handleDropStop(stop.id)}
                        onClick={() => setSelectedDestinationId(stop.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 text-xs transition-colors ${
                          selectedDestinationId === stop.id
                            ? "border-forest bg-forest/5"
                            : "border-forest/10 bg-cream-50 hover:border-forest/25"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          {canEdit && (
                            <GripVertical className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
                          )}
                          <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[10px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink">{stop.name}</p>
                            <p className="truncate text-[11px] capitalize text-ink-subtle">
                              {stop.category.replace("_", " ")}
                            </p>
                          </div>
                        </div>

                        {canEdit && (
                          <div
                            className="flex shrink-0 items-center gap-0.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() => moveStop(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Move stop up"
                              className="rounded p-1 text-ink-subtle hover:bg-white hover:text-forest disabled:opacity-30"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveStop(idx, 1)}
                              disabled={idx === trip.destinations.length - 1}
                              aria-label="Move stop down"
                              className="rounded p-1 text-ink-subtle hover:bg-white hover:text-forest disabled:opacity-30"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeStopMutation.mutate(stop.id)}
                              aria-label="Remove stop"
                              className="rounded p-1 text-ink-subtle hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>

              {/* Day Navigation & Activities */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <Calendar className="h-4 w-4 text-ocean" />
                    Day-wise Itinerary
                  </CardTitle>
                  {canEdit && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => addDayMutation.mutate()}
                      className="h-7 px-2 text-xs"
                    >
                      <Plus className="h-3 w-3" />
                      Day
                    </Button>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {trip.days.map((day) => (
                      <button
                        key={day.id}
                        type="button"
                        onClick={() => setSelectedDayId(day.id)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                          currentDay?.id === day.id
                            ? "bg-forest text-white"
                            : "bg-cream text-ink-muted hover:bg-forest/10 hover:text-forest"
                        }`}
                      >
                        Day {day.dayNumber}
                      </button>
                    ))}
                  </div>

                  {currentDay && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-heading text-sm font-bold text-ink">
                            {currentDay.title || `Day ${currentDay.dayNumber}`}
                          </p>
                          <p className="text-[11px] text-ink-subtle">
                            {format(new Date(currentDay.date), "EEE, MMM d, yyyy")}
                          </p>
                        </div>
                        {canEdit && (
                          <Button
                            size="sm"
                            onClick={() => {
                              setEditingActivity(null);
                              setActTitle("");
                              setActDesc("");
                              setActType("sightseeing");
                              setActTime("09:00 AM");
                              setActDuration("90");
                              setActCost("0");
                              setActivityDialogOpen(true);
                            }}
                            className="h-8 px-2.5 text-xs"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Activity
                          </Button>
                        )}
                      </div>

                      {currentDay.activities.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-forest/20 p-5 text-center text-xs text-ink-muted">
                          No activities scheduled for Day {currentDay.dayNumber}.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {currentDay.activities.map((act, actIdx) => (
                            <div
                              key={act.id}
                              className="rounded-xl border border-forest/10 bg-cream-50 p-3 text-xs"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex items-center gap-1.5">
                                    {act.startTime && (
                                      <span className="inline-flex items-center gap-1 font-medium text-ocean">
                                        <Clock className="h-3 w-3" />
                                        {act.startTime}
                                      </span>
                                    )}
                                    <Badge variant="outline" className="capitalize">
                                      {act.type}
                                    </Badge>
                                  </div>
                                  <p className="mt-1 font-semibold text-ink">
                                    {act.title}
                                  </p>
                                  {act.description && (
                                    <p className="mt-0.5 text-ink-muted">
                                      {act.description}
                                    </p>
                                  )}
                                </div>

                                <div className="flex shrink-0 flex-col items-end gap-1">
                                  <span className="font-semibold text-forest">
                                    {formatCurrency(act.estimatedCost, trip.currency)}
                                  </span>
                                  {canEdit && (
                                    <div className="flex gap-1">
                                      <button
                                        type="button"
                                        onClick={() => moveActivity(currentDay, actIdx, -1)}
                                        disabled={actIdx === 0}
                                        aria-label="Move activity up"
                                        className="rounded p-1 text-ink-subtle hover:bg-white hover:text-forest disabled:opacity-30"
                                      >
                                        <ArrowUp className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => moveActivity(currentDay, actIdx, 1)}
                                        disabled={actIdx === currentDay.activities.length - 1}
                                        aria-label="Move activity down"
                                        className="rounded p-1 text-ink-subtle hover:bg-white hover:text-forest disabled:opacity-30"
                                      >
                                        <ArrowDown className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setEditingActivity(act);
                                          setActTitle(act.title);
                                          setActDesc(act.description || "");
                                          setActType(act.type);
                                          setActTime(act.startTime || "");
                                          setActDuration(String(act.duration ?? 60));
                                          setActCost(String(act.estimatedCost));
                                          setActivityDialogOpen(true);
                                        }}
                                        aria-label="Edit activity"
                                        className="rounded p-1 text-ink-subtle hover:bg-white hover:text-forest"
                                      >
                                        <Pencil className="h-3 w-3" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          deleteActivityMutation.mutate(act.id)
                                        }
                                        aria-label="Delete activity"
                                        className="rounded p-1 text-ink-subtle hover:bg-destructive/10 hover:text-destructive"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Day Notes */}
                      <div className="space-y-1.5 border-t border-forest/10 pt-3">
                        <div className="flex items-center justify-between">
                          <Label className="text-xs text-ink-muted">Day Notes</Label>
                          {notesSavedBanner && (
                            <span className="text-[11px] font-medium text-forest">
                              Saved
                            </span>
                          )}
                        </div>
                        <Textarea
                          value={dayNotesDraft}
                          onChange={(e) => {
                            setDayNotesDraft(e.target.value);
                            setNotesSavedBanner(false);
                          }}
                          disabled={!canEdit}
                          placeholder="Packing reminders, check-in timings, or route notes..."
                          className="min-h-[64px] text-xs"
                        />
                        {canEdit && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => saveDayNotesMutation.mutate()}
                            disabled={saveDayNotesMutation.isPending}
                            className="h-7 px-2.5 text-xs"
                          >
                            <Save className="h-3 w-3" />
                            {saveDayNotesMutation.isPending ? "Saving..." : "Save Notes"}
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* CENTER PANEL: Live Interactive Leaflet Map */}
            <div className="h-[460px] lg:col-span-5 lg:h-[720px] lg:sticky lg:top-6">
              <TripMap
                stops={trip.destinations}
                route={route}
                selectedStopId={selectedDestinationId}
                onSelectStop={setSelectedDestinationId}
                isCalculatingRoute={isCalculatingRoute}
                routeError={routeError}
                className="h-full"
              />
            </div>

            {/* RIGHT PANEL: Route Segments, AI Assistant, Costs & Nearby */}
            <div className="space-y-4 lg:col-span-3">
              {/* Route Segments */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <Route className="h-4 w-4 text-forest" />
                    Route Segments
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {route && route.segments.length > 0 ? (
                    route.segments.map((seg, i) => (
                      <div
                        key={i}
                        className="rounded-xl bg-cream-50 p-2.5"
                      >
                        <p className="font-semibold text-ink">
                          {seg.fromName} → {seg.toName}
                        </p>
                        <p className="mt-0.5 text-ink-muted">
                          {seg.distanceKm} km • {Math.floor(seg.durationMinutes / 60)}h{" "}
                          {seg.durationMinutes % 60}m
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="text-ink-muted">
                      Add at least two stops to view segment-by-segment driving distances
                      and durations.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* AI Travel Suggestions */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <Sparkles className="h-4 w-4 text-ocean" />
                    AI Travel Assistant
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <form onSubmit={handleAskWorkspaceAI} className="flex gap-1.5">
                    <Input
                      value={aiQuestion}
                      onChange={(e) => setAiQuestion(e.target.value)}
                      placeholder="Ask for food or waterfall stops..."
                      className="h-9 text-xs"
                    />
                    <Button type="submit" size="sm" disabled={aiLoading} className="h-9 px-3">
                      {aiLoading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </Button>
                  </form>
                  {aiReply && (
                    <div className="rounded-xl bg-cream-50 p-3 text-xs leading-relaxed text-ink">
                      {aiReply}
                    </div>
                  )}
                  <Button variant="outline" size="sm" asChild className="w-full text-xs">
                    <Link
                      href={`/ai-planner?prompt=${encodeURIComponent(
                        `Suggest improvements or extra activities for my ${trip.destination} trip (${trip.travelers} travelers, budget ${trip.budget} ${trip.currency})`
                      )}`}
                    >
                      Open Full AI Planner
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {/* Quick Cost Summary */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-1.5 text-sm">
                    <Wallet className="h-4 w-4 text-sand-700" />
                    Budget Snapshot
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Planned Budget</span>
                    <span className="font-semibold">
                      {formatCurrency(trip.budget, trip.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-ink-muted">Actual Spent</span>
                    <span className="font-semibold text-ocean">
                      {formatCurrency(totalSpent, trip.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-forest/10 pt-2">
                    <span className="text-ink-muted">Per Person</span>
                    <span className="font-semibold text-forest">
                      {formatCurrency(trip.budget / Math.max(1, trip.travelers), trip.currency)}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* DEDICATED MAP TAB */}
        <TabsContent value="map">
          <div className="h-[620px]">
            <TripMap
              stops={trip.destinations}
              route={route}
              selectedStopId={selectedDestinationId}
              onSelectStop={setSelectedDestinationId}
              isCalculatingRoute={isCalculatingRoute}
              routeError={routeError}
              className="h-full"
            />
          </div>
        </TabsContent>

        {/* BUDGET TAB */}
        <TabsContent value="budget">
          <BudgetManager tripId={trip.id} userRole={trip.userRole} />
        </TabsContent>

        {/* DISCOVER TAB */}
        <TabsContent value="discover">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Compass className="h-4 w-4 text-ocean" />
                Add Curated & Nearby Attractions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {canEdit && (
                <div className="flex gap-2">
                  <Input
                    value={stopQuery}
                    onChange={(e) => setStopQuery(e.target.value)}
                    placeholder="Search any landmark, waterfall, hotel, or town..."
                    onKeyDown={(e) => e.key === "Enter" && handleSearchPlaces()}
                  />
                  <Button onClick={handleSearchPlaces} disabled={searchingStop}>
                    <Search className="h-4 w-4" />
                    Search
                  </Button>
                </div>
              )}

              {stopResults.length > 0 && (
                <div className="space-y-2">
                  {stopResults.map((place, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between rounded-xl border border-forest/10 bg-cream-50 p-3 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-ink">{place.name}</p>
                        <p className="text-ink-muted">{place.displayName}</p>
                      </div>
                      {canEdit && (
                        <Button
                          size="sm"
                          onClick={() =>
                            addStopMutation.mutate({
                              name: place.name,
                              address: place.displayName,
                              latitude: place.latitude,
                              longitude: place.longitude,
                              category: place.category,
                            })
                          }
                        >
                          Add to Route
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {EXPLORE_DESTINATIONS.slice(0, 4).map((dest) => (
                  <div
                    key={dest.id}
                    className="rounded-xl border border-forest/10 bg-white p-4 shadow-soft"
                  >
                    <Badge variant="outline" className="mb-2 capitalize">
                      {dest.category}
                    </Badge>
                    <h4 className="font-heading text-sm font-bold text-ink">
                      {dest.name}
                    </h4>
                    <p className="mt-1 text-xs text-ink-muted">{dest.location}</p>
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3 w-full text-xs"
                        onClick={() =>
                          addStopMutation.mutate({
                            name: dest.name,
                            address: `${dest.location}, ${dest.country}`,
                            latitude: dest.latitude,
                            longitude: dest.longitude,
                            category: dest.category,
                          })
                        }
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Add Stop
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TRAVELERS TAB */}
        <TabsContent value="travelers">
          <TripTravelersPanel
            tripId={trip.id}
            members={trip.members}
            invitations={trip.invitations}
            userRole={trip.userRole}
          />
        </TabsContent>
      </Tabs>

      {/* Add Stop Dialog */}
      <Dialog open={addStopOpen} onOpenChange={setAddStopOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add a Stop to Your Route</DialogTitle>
            <DialogDescription>
              Search verified locations via OpenStreetMap / OpenRouteService geocoding.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex gap-2">
              <Input
                value={stopQuery}
                onChange={(e) => setStopQuery(e.target.value)}
                placeholder="e.g., Athirappilly Waterfalls, Kerala"
                onKeyDown={(e) => e.key === "Enter" && handleSearchPlaces()}
              />
              <Button onClick={handleSearchPlaces} disabled={searchingStop}>
                {searchingStop ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>

            <div className="max-h-64 space-y-2 overflow-y-auto">
              {stopResults.map((place, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() =>
                    addStopMutation.mutate({
                      name: place.name,
                      address: place.displayName,
                      latitude: place.latitude,
                      longitude: place.longitude,
                      category: place.category,
                    })
                  }
                  className="w-full rounded-xl border border-forest/10 bg-cream-50 p-3 text-left text-xs transition-colors hover:border-forest/35 hover:bg-forest/5"
                >
                  <p className="font-semibold text-ink">{place.name}</p>
                  <p className="mt-0.5 text-ink-muted">{place.displayName}</p>
                </button>
              ))}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Activity Dialog */}
      <Dialog open={activityDialogOpen} onOpenChange={setActivityDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingActivity ? "Edit Activity" : "Add Day Activity"}
            </DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveActivityMutation.mutate();
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label>Title</Label>
              <Input
                required
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                placeholder="e.g., Sunrise trek at Eravikulam"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <select
                  value={actType}
                  onChange={(e) => setActType(e.target.value)}
                  className="flex h-10 w-full rounded-xl border border-forest/15 bg-white px-3 text-sm"
                >
                  <option value="sightseeing">Sightseeing</option>
                  <option value="adventure">Adventure</option>
                  <option value="food">Food & Dining</option>
                  <option value="stay">Stay</option>
                  <option value="transport">Transport</option>
                  <option value="relaxation">Relaxation</option>
                  <option value="shopping">Shopping</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label>Start Time</Label>
                <Input
                  value={actTime}
                  onChange={(e) => setActTime(e.target.value)}
                  placeholder="09:00 AM"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Duration (minutes)</Label>
                <Input
                  type="number"
                  min={0}
                  value={actDuration}
                  onChange={(e) => setActDuration(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Est. Cost ({trip.currency})</Label>
                <Input
                  type="number"
                  min={0}
                  value={actCost}
                  onChange={(e) => setActCost(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Notes</Label>
              <Textarea
                value={actDesc}
                onChange={(e) => setActDesc(e.target.value)}
                placeholder="Any booking notes or highlights..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActivityDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveActivityMutation.isPending}>
                {saveActivityMutation.isPending ? "Saving..." : "Save Activity"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Trip Metadata Dialog */}
      <Dialog open={editTripOpen} onOpenChange={setEditTripOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Trip Details</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              updateTripMetaMutation.mutate();
            }}
            className="space-y-3"
          >
            <div className="space-y-1">
              <Label>Title</Label>
              <Input
                required
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Start Date</Label>
                <Input
                  type="date"
                  required
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>End Date</Label>
                <Input
                  type="date"
                  required
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Travelers</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={editTravelers}
                  onChange={(e) => setEditTravelers(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Budget ({trip.currency})</Label>
                <Input
                  type="number"
                  min={0}
                  required
                  value={editBudget}
                  onChange={(e) => setEditBudget(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Overview</Label>
              <Textarea
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditTripOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={updateTripMetaMutation.isPending}>
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
