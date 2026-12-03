"use client";

import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, MapPin, Trash2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCurrency } from "@/lib/utils/money";

interface SavedPlaceItem {
  id: string;
  name: string;
  location: string;
  category: string;
  imageUrl: string | null;
  description: string | null;
  estimatedBudget: number | null;
}

export default function SavedPlacesPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery<{ places: SavedPlaceItem[] }>({
    queryKey: ["saved-places"],
    queryFn: async () => {
      const res = await fetch("/api/saved");
      if (!res.ok) throw new Error("Failed to load saved places");
      return res.json();
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/saved/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to remove place");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["saved-places"] });
    },
  });

  const places = data?.places ?? [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-heading text-3xl font-bold text-ink">Saved Places</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Destinations you bookmarked from Explore for future journeys.
          </p>
        </div>
        <Button variant="outline" asChild>
          <Link href="/explore">Discover More</Link>
        </Button>
      </div>

      {isLoading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : places.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-12 text-center">
          <Bookmark className="mx-auto h-10 w-10 text-ink-subtle" />
          <h2 className="mt-3 font-heading text-lg font-semibold text-ink">
            No saved destinations yet
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Browse curated landscapes on the Explore page and click the bookmark icon to
            save them here.
          </p>
          <Button asChild className="mt-5">
            <Link href="/explore">Explore Destinations</Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {places.map((place) => (
            <article
              key={place.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-forest/10 bg-white shadow-soft"
            >
              <div className="relative aspect-[16/10] bg-cream-200">
                {place.imageUrl ? (
                  <Image
                    src={place.imageUrl}
                    alt={place.name}
                    fill
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-ink-subtle">
                    <MapPin className="h-8 w-8" />
                  </div>
                )}
                <Badge className="absolute left-3 top-3 bg-white/90 text-forest capitalize">
                  {place.category}
                </Badge>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <h2 className="font-heading text-lg font-bold text-ink">
                    {place.name}
                  </h2>
                  <p className="flex items-center gap-1 text-xs text-ink-muted">
                    <MapPin className="h-3 w-3 text-forest" />
                    {place.location}
                  </p>
                  {place.description && (
                    <p className="mt-2 line-clamp-2 text-xs text-ink-muted">
                      {place.description}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-3">
                  <span className="text-xs font-semibold text-forest">
                    {place.estimatedBudget
                      ? `~${formatCurrency(place.estimatedBudget, "INR")}`
                      : "Custom"}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => removeMutation.mutate(place.id)}
                      aria-label={`Remove ${place.name}`}
                      className="rounded-lg border border-forest/15 p-2 text-ink-muted hover:border-destructive/30 hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <Button size="sm" asChild>
                      <Link
                        href={`/ai-planner?prompt=${encodeURIComponent(
                          `Plan a trip to ${place.name} (${place.location})`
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
          ))}
        </div>
      )}
    </div>
  );
}
