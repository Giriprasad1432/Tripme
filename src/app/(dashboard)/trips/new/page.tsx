"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { addDays, format } from "date-fns";
import { ArrowLeft, Loader2, MapPin, Sparkles } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

const newTripFormSchema = z.object({
  title: z.string().min(2, "Trip title is required").max(120),
  startingLocation: z.string().max(120).optional(),
  destination: z.string().min(2, "Destination is required").max(120),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().min(1, "End date is required"),
  budget: z.number().min(0, "Budget must be 0 or higher"),
  currency: z.string().min(3),
  travelers: z.number().int().min(1).max(100),
  transportMode: z.string().min(2),
  description: z.string().max(2000).optional(),
});

type NewTripFormValues = z.infer<typeof newTripFormSchema>;

export default function NewTripPage() {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);

  const defaultStart = format(addDays(new Date(), 7), "yyyy-MM-dd");
  const defaultEnd = format(addDays(new Date(), 11), "yyyy-MM-dd");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewTripFormValues>({
    resolver: zodResolver(newTripFormSchema),
    defaultValues: {
      currency: "INR",
      travelers: 2,
      budget: 25000,
      transportMode: "car",
      startDate: defaultStart,
      endDate: defaultEnd,
    },
  });

  async function onSubmit(values: NewTripFormValues) {
    setServerError(null);

    try {
      // Geocode starting location & destination via real API so map markers populate automatically
      const destinationsPayload: Array<{
        name: string;
        address?: string;
        latitude: number;
        longitude: number;
        category: string;
        orderIndex: number;
      }> = [];

      if (values.startingLocation?.trim()) {
        const startRes = await fetch(
          `/api/places/search?q=${encodeURIComponent(values.startingLocation)}&limit=1`
        );
        if (startRes.ok) {
          const startData = await startRes.json();
          const place = startData.places?.[0];
          if (place) {
            destinationsPayload.push({
              name: place.name,
              address: place.displayName,
              latitude: place.latitude,
              longitude: place.longitude,
              category: "starting_point",
              orderIndex: 0,
            });
          }
        }
      }

      const destRes = await fetch(
        `/api/places/search?q=${encodeURIComponent(values.destination)}&limit=1`
      );
      if (destRes.ok) {
        const destData = await destRes.json();
        const place = destData.places?.[0];
        if (place) {
          destinationsPayload.push({
            name: place.name,
            address: place.displayName,
            latitude: place.latitude,
            longitude: place.longitude,
            category: "destination",
            orderIndex: destinationsPayload.length,
          });
        }
      }

      const res = await fetch("/api/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          destinations: destinationsPayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setServerError(data.error || "Failed to create trip.");
        return;
      }

      router.push(`/trips/${data.trip.id}`);
    } catch {
      setServerError("Network error while creating trip.");
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" asChild size="sm">
          <Link href="/trips">
            <ArrowLeft className="h-4 w-4" />
            Back to My Trips
          </Link>
        </Button>

        <Button variant="outline" size="sm" asChild>
          <Link href="/ai-planner">
            <Sparkles className="h-4 w-4" />
            Prefer AI to build it?
          </Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">Create a new trip</CardTitle>
          <CardDescription>
            Set up your dates, starting point, budget, and travelers. You can add stops
            and activities in the interactive trip workspace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {serverError && (
            <div className="mb-5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="title">Trip Title</Label>
              <Input
                id="title"
                placeholder="e.g., Monsoon Escape to Munnar & Alleppey"
                {...register("title")}
              />
              {errors.title && (
                <p className="text-xs text-destructive">{errors.title.message}</p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="startingLocation">Starting Location</Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle" />
                  <Input
                    id="startingLocation"
                    placeholder="e.g., Vizianagaram"
                    className="pl-10"
                    {...register("startingLocation")}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="destination">Primary Destination</Label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-forest" />
                  <Input
                    id="destination"
                    placeholder="e.g., Kerala"
                    className="pl-10"
                    {...register("destination")}
                  />
                </div>
                {errors.destination && (
                  <p className="text-xs text-destructive">{errors.destination.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="startDate">Start Date</Label>
                <Input id="startDate" type="date" {...register("startDate")} />
                {errors.startDate && (
                  <p className="text-xs text-destructive">{errors.startDate.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="endDate">End Date</Label>
                <Input id="endDate" type="date" {...register("endDate")} />
                {errors.endDate && (
                  <p className="text-xs text-destructive">{errors.endDate.message}</p>
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="budget">Total Budget</Label>
                <Input id="budget" type="number" min={0} step="100" {...register("budget", { valueAsNumber: true })} />
                {errors.budget && (
                  <p className="text-xs text-destructive">{errors.budget.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="currency">Currency</Label>
                <select
                  id="currency"
                  {...register("currency")}
                  className="flex h-10 w-full rounded-xl border border-forest/15 bg-white px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="travelers">Travelers</Label>
                <Input id="travelers" type="number" min={1} max={100} {...register("travelers", { valueAsNumber: true })} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="transportMode">Primary Transport</Label>
              <select
                id="transportMode"
                {...register("transportMode")}
                className="flex h-10 w-full rounded-xl border border-forest/15 bg-white px-3 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-forest/40"
              >
                <option value="car">Car / Road Trip</option>
                <option value="train">Train</option>
                <option value="flight">Flight</option>
                <option value="bus">Bus</option>
                <option value="bike">Motorbike</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="description">Trip Notes & Goals</Label>
              <Textarea
                id="description"
                placeholder="Waterfalls, scenic viewpoints, local cuisine, and comfortable budget stays..."
                {...register("description")}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" type="button" asChild>
                <Link href="/trips">Cancel</Link>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating Trip...
                  </>
                ) : (
                  "Create Trip Workspace"
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
