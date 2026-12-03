"use client";

import Link from "next/link";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Plus,
  Sparkles,
  Search,
  MapPin,
  Calendar,
  Users,
  Copy,
  Trash2,
  ArrowRight,
  Briefcase,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/money";

interface TripListItem {
  id: string;
  title: string;
  startingLocation: string | null;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  totalSpent: number;
  currency: string;
  travelers: number;
  transportMode: string;
  userRole: "OWNER" | "EDITOR" | "VIEWER";
  destinations: { id: string }[];
  days: { id: string }[];
}

export default function TripsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ trips: TripListItem[] }>({
    queryKey: ["trips"],
    queryFn: async () => {
      const res = await fetch("/api/trips");
      if (!res.ok) throw new Error("Failed to load trips");
      return res.json();
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: async (tripId: string) => {
      const res = await fetch(`/api/trips/${tripId}/duplicate`, { method: "POST" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to duplicate trip");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (tripId: string) => {
      const res = await fetch(`/api/trips/${tripId}`, { method: "DELETE" });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "Failed to delete trip");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
    onError: (err: Error) => setErrorMsg(err.message),
  });

  const trips = (data?.trips ?? []).filter((t) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      t.title.toLowerCase().includes(q) ||
      t.destination.toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-3xl font-bold text-ink">My Trips</h1>
          <p className="mt-1 text-sm text-ink-muted">
            All your planned itineraries and shared group journeys.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link href="/trips/new">
              <Plus className="h-4 w-4" />
              Create Manually
            </Link>
          </Button>
          <Button asChild>
            <Link href="/ai-planner">
              <Sparkles className="h-4 w-4" />
              Plan with AI
            </Link>
          </Button>
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter trips by title or destination..."
          className="pl-10"
        />
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMsg}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-60 w-full rounded-2xl" />
          ))}
        </div>
      ) : trips.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-12 text-center">
          <Briefcase className="mx-auto h-10 w-10 text-ink-subtle" />
          <h3 className="mt-3 font-heading text-lg font-semibold text-ink">
            No trips found
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Start a fresh journey with AI or create a custom itinerary manually.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button asChild>
              <Link href="/ai-planner">Launch AI Planner</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/trips/new">New Manual Trip</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((trip) => (
            <article
              key={trip.id}
              className="flex flex-col justify-between rounded-2xl border border-forest/10 bg-white p-5 shadow-soft transition-all hover:shadow-elevated"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={trip.userRole === "OWNER" ? "default" : "ocean"}>
                    {trip.userRole}
                  </Badge>
                  <span className="text-xs capitalize text-ink-subtle">
                    {trip.transportMode}
                  </span>
                </div>

                <Link href={`/trips/${trip.id}`} className="mt-3 block group">
                  <h2 className="font-heading text-xl font-bold text-ink group-hover:text-forest">
                    {trip.title}
                  </h2>
                </Link>

                <div className="mt-3 space-y-1.5 text-xs text-ink-muted">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-forest" />
                    {trip.startingLocation
                      ? `${trip.startingLocation} → ${trip.destination}`
                      : trip.destination}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-ocean" />
                    {format(new Date(trip.startDate), "MMM d")} –{" "}
                    {format(new Date(trip.endDate), "MMM d, yyyy")} ({trip.days.length}{" "}
                    days)
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-sand-600" />
                    {trip.travelers} {trip.travelers === 1 ? "traveler" : "travelers"} •{" "}
                    {trip.destinations.length} stops
                  </p>
                </div>
              </div>

              <div className="mt-5 border-t border-forest/10 pt-4">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="text-ink-subtle">Budget</span>
                  <span className="font-heading text-sm font-bold text-forest">
                    {formatCurrency(trip.budget, trip.currency)}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => duplicateMutation.mutate(trip.id)}
                      disabled={duplicateMutation.isPending}
                      title="Duplicate trip"
                      className="rounded-lg border border-forest/15 p-2 text-ink-muted hover:bg-forest/5 hover:text-forest"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {trip.userRole === "OWNER" && (
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`Delete "${trip.title}"?`)) {
                            deleteMutation.mutate(trip.id);
                          }
                        }}
                        disabled={deleteMutation.isPending}
                        title="Delete trip"
                        className="rounded-lg border border-forest/15 p-2 text-ink-muted hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <Button size="sm" asChild>
                    <Link href={`/trips/${trip.id}`}>
                      Open Workspace
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
