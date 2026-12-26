import { NextResponse } from "next/server";
import { eachDayOfInterval, format } from "date-fns";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";
import { createTripSchema } from "@/lib/validators/trip";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const trips = await prisma.trip.findMany({
      where: {
        OR: [
          { ownerId: user.id },
          { members: { some: { userId: user.id } } },
        ],
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
          },
        },
        destinations: { orderBy: { orderIndex: "asc" } },
        days: { orderBy: { dayNumber: "asc" } },
        expenses: { select: { amount: true } },
      },
      orderBy: { startDate: "asc" },
    });

    const formatted = trips.map((t) => {
      const totalSpent = t.expenses.reduce(
        (sum, exp) => sum + Number(exp.amount),
        0
      );
      const role =
        t.ownerId === user.id
          ? "OWNER"
          : t.members.find((m) => m.userId === user.id)?.role ?? "VIEWER";

      return {
        ...t,
        budget: Number(t.budget),
        totalSpent,
        userRole: role,
      };
    });

    return NextResponse.json({ trips: formatted });
  } catch (error) {
    console.error("GET /api/trips error:", error);
    return NextResponse.json(
      { error: "Failed to load trips." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createTripSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid trip data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    if (data.endDate < data.startDate) {
      return NextResponse.json(
        { error: "End date must be on or after the start date." },
        { status: 400 }
      );
    }

    const trip = await prisma.$transaction(async (tx) => {
      const createdTrip = await tx.trip.create({
        data: {
          ownerId: user.id,
          title: data.title,
          startingLocation: data.startingLocation ?? null,
          destination: data.destination,
          startDate: data.startDate,
          endDate: data.endDate,
          budget: data.budget,
          currency: data.currency,
          travelers: data.travelers,
          transportMode: data.transportMode,
          description: data.description ?? null,
          coverImage: data.coverImage ?? null,
          ...(data.preferences
            ? { preferences: data.preferences as Prisma.InputJsonValue }
            : {}),
          members: {
            create: {
              userId: user.id,
              role: "OWNER",
            },
          },
        },
      });

      const destinationMap = new Map<string, string>();
      if (data.destinations && data.destinations.length > 0) {
        for (let i = 0; i < data.destinations.length; i++) {
          const d = data.destinations[i];
          const createdDest = await tx.destination.create({
            data: {
              tripId: createdTrip.id,
              name: d.name,
              address: d.address ?? null,
              latitude: d.latitude,
              longitude: d.longitude,
              category: d.category,
              orderIndex: d.orderIndex ?? i,
              notes: d.notes ?? null,
            },
          });
          destinationMap.set(d.name.toLowerCase(), createdDest.id);
        }
      }

      if (data.days && data.days.length > 0) {
        for (const day of data.days) {
          const createdDay = await tx.tripDay.create({
            data: {
              tripId: createdTrip.id,
              dayNumber: day.dayNumber,
              date: day.date,
              title: day.title ?? `Day ${day.dayNumber}`,
              notes: day.notes ?? null,
            },
          });

          if (day.activities && day.activities.length > 0) {
            for (let j = 0; j < day.activities.length; j++) {
              const act = day.activities[j];
              const destId = act.destinationName
                ? destinationMap.get(act.destinationName.toLowerCase()) ?? null
                : null;
              await tx.activity.create({
                data: {
                  dayId: createdDay.id,
                  destinationId: destId,
                  title: act.title,
                  description: act.description ?? null,
                  type: act.type,
                  startTime: act.startTime ?? null,
                  duration: act.duration ?? null,
                  estimatedCost: act.estimatedCost,
                  orderIndex: act.orderIndex ?? j,
                },
              });
            }
          }
        }
      } else {
        const interval = eachDayOfInterval({
          start: data.startDate,
          end: data.endDate,
        }).slice(0, 30);

        for (let i = 0; i < interval.length; i++) {
          await tx.tripDay.create({
            data: {
              tripId: createdTrip.id,
              dayNumber: i + 1,
              date: interval[i],
              title: `Day ${i + 1} — ${format(interval[i], "MMM d")}`,
            },
          });
        }
      }

      return createdTrip;
    });

    return NextResponse.json(
      { trip: { ...trip, budget: Number(trip.budget) } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/trips error:", error);
    return NextResponse.json(
      { error: "Failed to create trip." },
      { status: 500 }
    );
  }
}
