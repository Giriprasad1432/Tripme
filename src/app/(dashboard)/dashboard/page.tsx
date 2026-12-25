import Link from "next/link";
import { format } from "date-fns";
import {
  Sparkles,
  Plus,
  Calendar,
  MapPin,
  Wallet,
  Bookmark,
  Briefcase,
  ArrowRight,
  Users,
  AlertTriangle,
  History,
  Compass,
  Clock,
} from "lucide-react";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { isSupabaseServerConfigured } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/utils/money";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EXPLORE_DESTINATIONS } from "@/features/destinations/catalog";

export default async function DashboardPage() {
  const configured = isSupabaseServerConfigured();
  const user = await getCurrentUser();

  if (!configured || !user) {
    return (
      <div className="mx-auto max-w-3xl py-10">
        <Card className="border-sand/40 bg-white">
          <CardHeader>
            <div className="flex items-center gap-2 text-sand-700">
              <AlertTriangle className="h-5 w-5" />
              <CardTitle>Connect Supabase & Database to Activate Your Workspace</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-ink-muted">
            <p>
              TripMe requires your Supabase PostgreSQL and Authentication environment
              variables (<code>DATABASE_URL</code>, <code>DIRECT_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code>,{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>) to store trips and sign in users.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/explore">Explore Destinations</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/login">Go to Login</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const [trips, savedPlaces, recentExpenses, recentActivities, pendingInvites] =
    await Promise.all([
      prisma.trip.findMany({
        where: {
          OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
        },
        include: {
          destinations: { select: { id: true } },
          days: { select: { id: true } },
          expenses: { select: { amount: true } },
          members: { select: { id: true } },
        },
        orderBy: { startDate: "asc" },
      }),
      prisma.savedPlace.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      prisma.expense.findMany({
        where: { userId: user.id },
        include: { trip: { select: { id: true, title: true, currency: true } } },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
      prisma.activity.findMany({
        where: {
          day: {
            trip: {
              OR: [{ ownerId: user.id }, { members: { some: { userId: user.id } } }],
            },
          },
        },
        include: {
          day: {
            select: {
              dayNumber: true,
              trip: { select: { id: true, title: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
      prisma.tripInvitation.count({
        where: {
          email: { equals: user.email, mode: "insensitive" },
          status: "PENDING",
        },
      }),
    ]);

  const now = new Date();
  const upcomingTrips = trips.filter((t) => t.endDate >= now);
  const previousTrips = trips.filter((t) => t.endDate < now).reverse();

  const totalBudget = trips.reduce((acc, t) => acc + Number(t.budget), 0);
  const totalSpent = trips.reduce(
    (acc, t) =>
      acc + t.expenses.reduce((sum, e) => sum + Number(e.amount), 0),
    0
  );
  const totalStops = trips.reduce((acc, t) => acc + t.destinations.length, 0);
  const totalDays = trips.reduce((acc, t) => acc + t.days.length, 0);
  const budgetUtilization =
    totalBudget > 0 ? Math.min(Math.round((totalSpent / totalBudget) * 100), 100) : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Welcome Section */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ocean">
            Travel Command Center
          </p>
          <h1 className="mt-1 font-heading text-3xl font-bold text-ink">
            Welcome back, {user.name?.split(" ")[0] || "Explorer"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Track upcoming routes, review past adventures, and manage shared travel budgets.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="outline" asChild>
            <Link href="/trips/new">
              <Plus className="h-4 w-4" />
              Create New Trip
            </Link>
          </Button>
          <Button asChild>
            <Link href="/ai-planner">
              <Sparkles className="h-4 w-4" />
              AI Trip Planner
            </Link>
          </Button>
        </div>
      </div>

      {/* Travel Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-ink-subtle">Total Trips</p>
              <p className="mt-1 font-heading text-2xl font-bold text-ink">
                {trips.length}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {upcomingTrips.length} upcoming • {previousTrips.length} completed
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest/10 text-forest">
              <Briefcase className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-ink-subtle">Stops & Days</p>
              <p className="mt-1 font-heading text-2xl font-bold text-ink">
                {totalStops} stops
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Across {totalDays} planned travel days
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ocean/15 text-ocean">
              <Compass className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-ink-subtle">Saved Destinations</p>
              <p className="mt-1 font-heading text-2xl font-bold text-ink">
                {savedPlaces.length}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Ready to convert into trips
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sand/25 text-sand-700">
              <Bookmark className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-ink-subtle">Group Invitations</p>
              <p className="mt-1 font-heading text-2xl font-bold text-ink">
                {pendingInvites}
              </p>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                Pending collaboration invites
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-forest/10 text-forest">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Budget Overview Banner */}
      <Card>
        <CardContent className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ocean">
              <Wallet className="h-3.5 w-3.5" />
              Portfolio Budget Overview
            </div>
            <p className="font-heading text-lg font-bold text-ink">
              {formatCurrency(totalSpent, "INR")} spent of{" "}
              <span className="text-forest">{formatCurrency(totalBudget, "INR")}</span>{" "}
              planned
            </p>
          </div>
          <div className="w-full max-w-sm space-y-1.5">
            <div className="flex justify-between text-xs text-ink-muted">
              <span>Utilization</span>
              <span className="font-semibold text-forest">{budgetUtilization}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-cream-200">
              <div
                className="h-full rounded-full bg-forest transition-all"
                style={{ width: `${budgetUtilization}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left 2 Columns: Upcoming & Previous Trips */}
        <div className="space-y-8 lg:col-span-2">
          {/* Upcoming Trips */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-xl font-semibold text-ink">
                Upcoming trips
              </h2>
              <Link
                href="/trips"
                className="inline-flex items-center gap-1 text-sm font-medium text-forest hover:text-ocean"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {upcomingTrips.length === 0 ? (
              <Card className="border-dashed border-forest/20">
                <CardContent className="p-8 text-center">
                  <Sparkles className="mx-auto h-9 w-9 text-ocean" />
                  <h3 className="mt-3 font-heading text-lg font-semibold text-ink">
                    No upcoming journeys yet
                  </h3>
                  <p className="mx-auto mt-1 max-w-md text-sm text-ink-muted">
                    Describe your dream getaway to TripMe AI or build a custom multi-stop
                    road trip from scratch.
                  </p>
                  <div className="mt-5 flex justify-center gap-3">
                    <Button asChild>
                      <Link href="/ai-planner">Plan with AI</Link>
                    </Button>
                    <Button variant="outline" asChild>
                      <Link href="/trips/new">Create Manually</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {upcomingTrips.slice(0, 4).map((trip) => {
                  const spent = trip.expenses.reduce((s, e) => s + Number(e.amount), 0);
                  return (
                    <Link
                      key={trip.id}
                      href={`/trips/${trip.id}`}
                      className="group block rounded-2xl border border-forest/10 bg-white p-5 shadow-soft transition-all hover:-translate-y-0.5 hover:border-forest/25 hover:shadow-elevated"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Badge variant="ocean" className="mb-2">
                            {trip.travelers}{" "}
                            {trip.travelers === 1 ? "Traveler" : "Travelers"}
                          </Badge>
                          <h3 className="font-heading text-lg font-semibold text-ink group-hover:text-forest">
                            {trip.title}
                          </h3>
                        </div>
                        <ArrowRight className="h-4 w-4 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-forest" />
                      </div>

                      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink-muted">
                        <MapPin className="h-3.5 w-3.5 text-forest" />
                        {trip.destination}
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-subtle">
                        <Calendar className="h-3.5 w-3.5" />
                        {format(trip.startDate, "MMM d")} –{" "}
                        {format(trip.endDate, "MMM d, yyyy")}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-forest/10 pt-3 text-xs">
                        <span className="text-ink-subtle">
                          {trip.destinations.length} stops • {trip.members.length} members
                        </span>
                        <span className="font-semibold text-forest">
                          {formatCurrency(spent, trip.currency)} /{" "}
                          {formatCurrency(Number(trip.budget), trip.currency)}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Previous Trips */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-heading text-lg font-semibold text-ink">
                <History className="h-4 w-4 text-ink-muted" />
                Previous trips
              </h2>
              {previousTrips.length > 0 && (
                <span className="text-xs text-ink-subtle">
                  {previousTrips.length} completed
                </span>
              )}
            </div>

            {previousTrips.length === 0 ? (
              <div className="rounded-2xl border border-forest/10 bg-white/70 p-5 text-xs text-ink-muted">
                Completed trips appear here automatically once their return date passes.
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {previousTrips.slice(0, 4).map((trip) => (
                  <Link
                    key={trip.id}
                    href={`/trips/${trip.id}`}
                    className="flex items-center justify-between rounded-2xl border border-forest/10 bg-white p-4 shadow-soft transition-colors hover:border-forest/25"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-heading text-sm font-semibold text-ink">
                        {trip.title}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-subtle">
                        {trip.destination} • {format(trip.endDate, "MMM yyyy")}
                      </p>
                    </div>
                    <Badge variant="outline">Completed</Badge>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Inspiration Strip */}
          <div className="pt-1">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-heading text-lg font-semibold text-ink">
                Recommended destinations
              </h2>
              <Link
                href="/explore"
                className="text-xs font-medium text-ocean hover:underline"
              >
                Explore catalog →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {EXPLORE_DESTINATIONS.slice(0, 3).map((dest) => (
                <Link
                  key={dest.id}
                  href={`/explore?highlight=${dest.id}`}
                  className="rounded-xl border border-forest/10 bg-white p-3.5 shadow-soft transition-colors hover:border-forest/25"
                >
                  <p className="text-xs font-medium capitalize text-ocean">
                    {dest.category}
                  </p>
                  <p className="mt-0.5 font-heading text-sm font-semibold text-ink">
                    {dest.name}
                  </p>
                  <p className="mt-1 text-xs text-ink-subtle">
                    ~{formatCurrency(dest.estimatedBudgetInr, "INR")} / person
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Saved Places & Recent Activities */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">Saved destinations</CardTitle>
                <Link href="/saved" className="text-xs font-medium text-ocean hover:underline">
                  Manage
                </Link>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {savedPlaces.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Save places from the{" "}
                  <Link href="/explore" className="font-medium text-forest underline">
                    Explore
                  </Link>{" "}
                  page to keep inspiration handy.
                </p>
              ) : (
                savedPlaces.map((place) => (
                  <div
                    key={place.id}
                    className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-ink">{place.name}</p>
                      <p className="text-xs text-ink-subtle">{place.location}</p>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {place.category}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Clock className="h-4 w-4 text-ocean" />
                Recent activities
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {recentActivities.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  Activities you add to trip days will appear here.
                </p>
              ) : (
                recentActivities.map((act) => (
                  <Link
                    key={act.id}
                    href={`/trips/${act.day.trip.id}`}
                    className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 transition-colors hover:bg-cream-200"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {act.title}
                      </p>
                      <p className="truncate text-xs text-ink-subtle">
                        {act.day.trip.title} • Day {act.day.dayNumber}
                      </p>
                    </div>
                    <Badge variant="outline" className="ml-2 shrink-0 capitalize">
                      {act.type}
                    </Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Recent expenses</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentExpenses.length === 0 ? (
                <p className="text-xs text-ink-muted">
                  No expenses logged yet. Open any trip&apos;s Budget tab to track spending.
                </p>
              ) : (
                recentExpenses.map((exp) => (
                  <Link
                    key={exp.id}
                    href={`/trips/${exp.trip.id}/budget`}
                    className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 transition-colors hover:bg-cream-200"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">
                        {exp.description}
                      </p>
                      <p className="truncate text-xs text-ink-subtle">
                        {exp.trip.title}
                      </p>
                    </div>
                    <span className="ml-2 shrink-0 text-sm font-semibold text-forest">
                      {formatCurrency(Number(exp.amount), exp.trip.currency)}
                    </span>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
