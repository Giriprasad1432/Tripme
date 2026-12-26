"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  MapPin,
  Calendar,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  ArrowRight,
  Compass,
  TrendingUp,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  EXPLORE_DESTINATIONS,
  DESTINATION_CATEGORIES,
} from "@/features/destinations/catalog";
import { formatCurrency } from "@/lib/utils/money";
import type { ExploreDestination } from "@/types";

const BUDGET_FILTERS = [
  { id: "all", label: "Any Budget", max: Infinity },
  { id: "budget", label: "Under ₹10,000", max: 10000 },
  { id: "mid", label: "₹10,000 – ₹20,000", max: 20000 },
  { id: "premium", label: "₹20,000+", max: Infinity, min: 20000 },
] as const;

export function DestinationExplorer({
  initialHighlight,
}: {
  initialHighlight?: string;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [budgetFilter, setBudgetFilter] = useState<string>("all");
  const [savedIds, setSavedIds] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [selectedDest, setSelectedDest] = useState<ExploreDestination | null>(
    () => EXPLORE_DESTINATIONS.find((d) => d.id === initialHighlight) ?? null
  );

  useEffect(() => {
    fetch("/api/destinations")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.destinations) return;
        const map: Record<string, string> = {};
        for (const d of data.destinations as Array<{
          id: string;
          isSaved?: boolean;
          savedId?: string | null;
        }>) {
          if (d.isSaved && d.savedId) {
            map[d.id] = d.savedId;
          }
        }
        setSavedIds(map);
      })
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    return EXPLORE_DESTINATIONS.filter((dest) => {
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        dest.name.toLowerCase().includes(q) ||
        dest.location.toLowerCase().includes(q) ||
        dest.description.toLowerCase().includes(q) ||
        dest.highlights.some((h) => h.toLowerCase().includes(q));

      const matchesCategory = category === "all" || dest.category === category;

      let matchesBudget = true;
      if (budgetFilter === "budget") {
        matchesBudget = dest.estimatedBudgetInr <= 10000;
      } else if (budgetFilter === "mid") {
        matchesBudget =
          dest.estimatedBudgetInr > 10000 && dest.estimatedBudgetInr <= 20000;
      } else if (budgetFilter === "premium") {
        matchesBudget = dest.estimatedBudgetInr > 20000;
      }

      return matchesSearch && matchesCategory && matchesBudget;
    });
  }, [search, category, budgetFilter]);

  async function handleSaveDestination(dest: ExploreDestination) {
    setSavingId(dest.id);
    setStatusMessage(null);
    const existingSavedId = savedIds[dest.id];
    try {
      if (existingSavedId) {
        const res = await fetch(`/api/saved/${existingSavedId}`, {
          method: "DELETE",
        });
        if (res.status === 401) {
          router.push(`/login?next=/explore`);
          return;
        }
        if (res.ok) {
          setSavedIds((prev) => {
            const next = { ...prev };
            delete next[dest.id];
            return next;
          });
          setStatusMessage(`Removed "${dest.name}" from Saved Places.`);
        } else {
          const data = await res.json().catch(() => ({}));
          setStatusMessage(data.error || "Could not remove saved place.");
        }
        return;
      }

      const res = await fetch("/api/saved", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: dest.name,
          location: `${dest.location}, ${dest.country}`,
          category: dest.category,
          latitude: dest.latitude,
          longitude: dest.longitude,
          imageUrl: dest.imageUrl,
          description: dest.description,
          estimatedBudget: dest.estimatedBudgetInr,
        }),
      });
      if (res.status === 401) {
        router.push(`/login?next=/explore`);
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setSavedIds((prev) => ({ ...prev, [dest.id]: data.place?.id || "saved" }));
        setStatusMessage(`Saved "${dest.name}" to your Saved Places.`);
      } else {
        const data = await res.json().catch(() => ({}));
        setStatusMessage(data.error || "Could not save place right now.");
      }
    } catch {
      setStatusMessage("Network error while saving place.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-forest/10 pb-8 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
            <Compass className="h-4 w-4" />
            Destination Discovery
          </span>
          <h1 className="mt-2 font-heading text-3xl font-bold text-ink sm:text-4xl">
            Explore destinations
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted sm:text-base">
            Filter curated landscapes by travel style and per-person budget, save favorites,
            or launch an AI itinerary in one click.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Kerala, beaches, waterfalls..."
            className="pl-10"
            aria-label="Search destinations"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Category filter">
          {DESTINATION_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                category === cat.id
                  ? "bg-forest text-white"
                  : "border border-forest/15 bg-white text-ink-muted hover:border-forest/35 hover:text-forest"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-subtle">Per-person budget:</span>
          {BUDGET_FILTERS.map((b) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setBudgetFilter(b.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                budgetFilter === b.id
                  ? "bg-ocean text-white"
                  : "bg-cream-200/80 text-ink-muted hover:bg-ocean/10 hover:text-ocean"
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>
      </div>

      {statusMessage && (
        <div className="mt-4 rounded-xl border border-forest/15 bg-forest/5 px-4 py-2.5 text-sm text-forest">
          {statusMessage}
        </div>
      )}

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="mt-14 rounded-2xl border border-dashed border-forest/20 bg-white p-12 text-center">
          <Compass className="mx-auto h-10 w-10 text-ink-subtle" />
          <h3 className="mt-3 font-heading text-lg font-semibold text-ink">
            No destinations match those filters
          </h3>
          <p className="mt-1 text-sm text-ink-muted">
            Try clearing your search or Ask TripMe AI to plan any custom location worldwide.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setCategory("all");
                setBudgetFilter("all");
              }}
            >
              Reset filters
            </Button>
            <Button asChild>
              <Link href="/ai-planner">Plan Custom Destination</Link>
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((dest) => {
            const isSaved = Boolean(savedIds[dest.id]);
            return (
              <article
                key={dest.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-soft transition-all duration-300 hover:shadow-elevated"
              >
                <div className="relative aspect-[4/3] overflow-hidden">
                  <Image
                    src={dest.imageUrl}
                    alt={`${dest.name} in ${dest.location}`}
                    fill
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/65 via-transparent to-transparent" />
                  <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                    <Badge className="bg-white/90 text-forest capitalize backdrop-blur-sm">
                      {dest.category}
                    </Badge>
                    {dest.trending && (
                      <Badge variant="sand" className="bg-sand/95 text-ink">
                        <TrendingUp className="h-3 w-3" />
                        Trending
                      </Badge>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSaveDestination(dest)}
                    disabled={savingId === dest.id}
                    aria-label={`Save ${dest.name}`}
                    className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-forest shadow-sm backdrop-blur-sm transition-colors hover:bg-white"
                  >
                    {isSaved ? (
                      <BookmarkCheck className="h-4 w-4 text-ocean" />
                    ) : (
                      <Bookmark className="h-4 w-4" />
                    )}
                  </button>
                  <div className="absolute bottom-3.5 left-4 right-4 text-white">
                    <p className="flex items-center gap-1 text-xs text-cream/90">
                      <MapPin className="h-3 w-3" />
                      {dest.location}, {dest.country}
                    </p>
                    <h2 className="font-heading text-xl font-bold text-white">
                      {dest.name}
                    </h2>
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <p className="text-sm leading-relaxed text-ink-muted">
                      {dest.description}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {dest.highlights.slice(0, 3).map((h) => (
                        <span
                          key={h}
                          className="rounded-lg bg-cream px-2.5 py-1 text-xs text-ink-muted"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-forest/10 pt-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider text-ink-subtle">
                        Est. Budget
                      </p>
                      <p className="font-heading text-sm font-bold text-forest">
                        {formatCurrency(dest.estimatedBudgetInr, "INR")} / person
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setSelectedDest(dest)}
                      >
                        Explore
                      </Button>
                      <Button size="sm" asChild>
                        <Link
                          href={`/ai-planner?prompt=${encodeURIComponent(
                            `Plan a ${dest.recommendedDays}-day trip to ${dest.name} (${dest.location}) covering ${dest.highlights.join(", ")}`
                          )}`}
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                          Plan
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Destination Details Dialog */}
      <Dialog
        open={Boolean(selectedDest)}
        onOpenChange={(open) => !open && setSelectedDest(null)}
      >
        {selectedDest && (
          <DialogContent className="max-w-2xl overflow-hidden p-0">
            <div className="relative h-56 w-full">
              <Image
                src={selectedDest.imageUrl}
                alt={selectedDest.name}
                fill
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/20 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <Badge className="mb-2 bg-sand text-ink capitalize">
                  {selectedDest.category}
                </Badge>
                <DialogTitle className="font-heading text-2xl font-bold text-white">
                  {selectedDest.name}
                </DialogTitle>
                <DialogDescription className="text-cream/90">
                  {selectedDest.location}, {selectedDest.country} • Best time:{" "}
                  {selectedDest.bestTime}
                </DialogDescription>
              </div>
            </div>

            <div className="space-y-5 p-6">
              <p className="text-sm leading-relaxed text-ink-muted">
                {selectedDest.description}
              </p>

              <div className="grid grid-cols-2 gap-4 rounded-xl bg-cream p-4 sm:grid-cols-3">
                <div>
                  <p className="text-xs text-ink-subtle">Estimated Cost</p>
                  <p className="font-heading text-base font-bold text-forest">
                    {formatCurrency(selectedDest.estimatedBudgetInr, "INR")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-subtle">Recommended Stay</p>
                  <p className="flex items-center gap-1 font-heading text-base font-bold text-ink">
                    <Calendar className="h-4 w-4 text-ocean" />
                    {selectedDest.recommendedDays} Days
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-xs text-ink-subtle">Coordinates</p>
                  <p className="font-mono text-xs font-medium text-ink-muted">
                    {selectedDest.latitude.toFixed(4)}, {selectedDest.longitude.toFixed(4)}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-heading text-sm font-semibold text-ink">
                  Top Highlights
                </h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedDest.highlights.map((h) => (
                    <Badge key={h} variant="outline">
                      {h}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-forest/10 pt-4">
                <p className="text-xs text-ink-subtle">
                  Image: {selectedDest.imageAttribution}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => handleSaveDestination(selectedDest)}
                    disabled={savingId === selectedDest.id}
                  >
                    <Bookmark className="h-4 w-4" />
                    {savedIds[selectedDest.id] ? "Saved" : "Save Place"}
                  </Button>
                  <Button asChild>
                    <Link
                      href={`/ai-planner?prompt=${encodeURIComponent(
                        `Plan a ${selectedDest.recommendedDays}-day trip to ${selectedDest.name} (${selectedDest.location}) within ₹${selectedDest.estimatedBudgetInr * 2} for 2 travelers`
                      )}`}
                    >
                      Plan with AI
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </Button>
                </div>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
