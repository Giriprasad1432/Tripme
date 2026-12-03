"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Users, Mail, Check, X, ArrowRight, MapPin, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface IncomingInvite {
  id: string;
  role: string;
  trip: {
    id: string;
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    travelers: number;
  };
  inviter: {
    name: string | null;
    email: string;
  } | null;
}

interface TripSummary {
  id: string;
  title: string;
  destination: string;
  startDate: string;
  endDate: string;
  travelers: number;
  userRole: string;
  members: Array<{ id: string }>;
}

export default function GroupTripsPage() {
  const queryClient = useQueryClient();

  const { data: invitesData, isLoading: loadingInvites } = useQuery<{
    incoming: IncomingInvite[];
  }>({
    queryKey: ["invitations"],
    queryFn: async () => {
      const res = await fetch("/api/invitations");
      if (!res.ok) throw new Error("Failed to load invitations");
      return res.json();
    },
  });

  const { data: tripsData, isLoading: loadingTrips } = useQuery<{
    trips: TripSummary[];
  }>({
    queryKey: ["trips"],
    queryFn: async () => {
      const res = await fetch("/api/trips");
      if (!res.ok) throw new Error("Failed to load trips");
      return res.json();
    },
  });

  const respondMutation = useMutation({
    mutationFn: async ({
      id,
      action,
    }: {
      id: string;
      action: "ACCEPT" | "DECLINE";
    }) => {
      const res = await fetch(`/api/invitations/${id}/respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error("Failed to respond");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invitations"] });
      queryClient.invalidateQueries({ queryKey: ["trips"] });
    },
  });

  const incoming = invitesData?.incoming ?? [];
  const groupTrips = (tripsData?.trips ?? []).filter(
    (t) => t.members.length > 1 || t.travelers > 1 || t.userRole !== "OWNER"
  );

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div>
        <h1 className="font-heading text-3xl font-bold text-ink">Group Travel</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Respond to trip invitations and collaborate on shared itineraries and expenses.
        </p>
      </div>

      {/* Incoming Invitations */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Mail className="h-4 w-4 text-ocean" />
            Pending Invitations ({incoming.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingInvites ? (
            <Skeleton className="h-20 w-full" />
          ) : incoming.length === 0 ? (
            <p className="text-sm text-ink-muted">
              No pending group invitations right now.
            </p>
          ) : (
            <div className="space-y-3">
              {incoming.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-forest/10 bg-cream-50 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="ocean">{inv.role}</Badge>
                      <span className="text-xs text-ink-subtle">
                        Invited by {inv.inviter?.name || inv.inviter?.email || "a friend"}
                      </span>
                    </div>
                    <h3 className="mt-1 font-heading text-base font-bold text-ink">
                      {inv.trip.title}
                    </h3>
                    <p className="text-xs text-ink-muted">
                      {inv.trip.destination} •{" "}
                      {format(new Date(inv.trip.startDate), "MMM d")} –{" "}
                      {format(new Date(inv.trip.endDate), "MMM d, yyyy")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        respondMutation.mutate({ id: inv.id, action: "DECLINE" })
                      }
                      disabled={respondMutation.isPending}
                    >
                      <X className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        respondMutation.mutate({ id: inv.id, action: "ACCEPT" })
                      }
                      disabled={respondMutation.isPending}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Accept & Join
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Shared Group Trips */}
      <div className="space-y-4">
        <h2 className="font-heading text-xl font-semibold text-ink">
          Collaborative & Group Trips
        </h2>
        {loadingTrips ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-44 rounded-2xl" />
            ))}
          </div>
        ) : groupTrips.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-forest/20 bg-white p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-ink-subtle" />
            <h3 className="mt-3 font-heading text-lg font-semibold text-ink">
              No group trips yet
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              Open any trip workspace and go to the Travelers tab to invite friends.
            </p>
            <Button asChild className="mt-4">
              <Link href="/trips">Go to My Trips</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groupTrips.map((trip) => (
              <Link
                key={trip.id}
                href={`/trips/${trip.id}`}
                className="group rounded-2xl border border-forest/10 bg-white p-5 shadow-soft transition-all hover:border-forest/25 hover:shadow-elevated"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="default">{trip.userRole}</Badge>
                  <span className="text-xs text-ink-subtle">
                    {trip.members.length} members
                  </span>
                </div>
                <h3 className="mt-3 font-heading text-lg font-bold text-ink group-hover:text-forest">
                  {trip.title}
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-muted">
                  <MapPin className="h-3.5 w-3.5 text-forest" />
                  {trip.destination}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-subtle">
                  <Calendar className="h-3.5 w-3.5" />
                  {format(new Date(trip.startDate), "MMM d")} –{" "}
                  {format(new Date(trip.endDate), "MMM d, yyyy")}
                </p>
                <div className="mt-4 flex items-center justify-end text-xs font-semibold text-forest">
                  Open Collaboration Workspace <ArrowRight className="ml-1 h-3.5 w-3.5" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
