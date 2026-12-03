import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;
  const access = await requireTripAccess(id, user.id, ["OWNER", "EDITOR", "VIEWER"]);
  if (access.errorResponse) return access.errorResponse;

  try {
    const source = await prisma.trip.findUnique({
      where: { id },
      include: {
        destinations: { orderBy: { orderIndex: "asc" } },
        days: {
          orderBy: { dayNumber: "asc" },
          include: { activities: { orderBy: { orderIndex: "asc" } } },
        },
      },
    });

    if (!source) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    const cloned = await prisma.$transaction(async (tx) => {
      const newTrip = await tx.trip.create({
        data: {
          ownerId: user.id,
          title: `${source.title} (Copy)`,
          startingLocation: source.startingLocation,
          destination: source.destination,
          startDate: source.startDate,
          endDate: source.endDate,
          budget: source.budget,
          currency: source.currency,
          travelers: source.travelers,
          transportMode: source.transportMode,
          description: source.description,
          coverImage: source.coverImage,
          members: {
            create: { userId: user.id, role: "OWNER" },
          },
        },
      });

      const destIdMap = new Map<string, string>();
      for (const dest of source.destinations) {
        const newDest = await tx.destination.create({
          data: {
            tripId: newTrip.id,
            name: dest.name,
            address: dest.address,
            latitude: dest.latitude,
            longitude: dest.longitude,
            category: dest.category,
            orderIndex: dest.orderIndex,
            notes: dest.notes,
          },
        });
        destIdMap.set(dest.id, newDest.id);
      }

      for (const day of source.days) {
        const newDay = await tx.tripDay.create({
          data: {
            tripId: newTrip.id,
            dayNumber: day.dayNumber,
            date: day.date,
            title: day.title,
            notes: day.notes,
          },
        });

        for (const act of day.activities) {
          await tx.activity.create({
            data: {
              dayId: newDay.id,
              destinationId: act.destinationId
                ? destIdMap.get(act.destinationId) ?? null
                : null,
              title: act.title,
              description: act.description,
              type: act.type,
              startTime: act.startTime,
              duration: act.duration,
              estimatedCost: act.estimatedCost,
              orderIndex: act.orderIndex,
            },
          });
        }
      }

      return newTrip;
    });

    return NextResponse.json(
      { trip: { ...cloned, budget: Number(cloned.budget) } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/trips/[id]/duplicate error:", error);
    return NextResponse.json(
      { error: "Failed to duplicate trip." },
      { status: 500 }
    );
  }
}
