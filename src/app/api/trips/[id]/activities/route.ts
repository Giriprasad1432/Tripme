import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { createActivitySchema } from "@/lib/validators/trip";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;
  const access = await requireTripAccess(id, user.id, ["OWNER", "EDITOR"]);
  if (access.errorResponse) return access.errorResponse;

  try {
    const body = await request.json();
    const parsed = createActivitySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid activity data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const day = await prisma.tripDay.findFirst({
      where: { id: parsed.data.dayId, tripId: id },
    });

    if (!day) {
      return NextResponse.json(
        { error: "Trip day does not belong to this trip." },
        { status: 404 }
      );
    }

    const activity = await prisma.activity.create({
      data: {
        dayId: parsed.data.dayId,
        destinationId: parsed.data.destinationId ?? null,
        title: parsed.data.title,
        description: parsed.data.description ?? null,
        type: parsed.data.type,
        startTime: parsed.data.startTime ?? null,
        duration: parsed.data.duration ?? null,
        estimatedCost: parsed.data.estimatedCost,
        orderIndex: parsed.data.orderIndex,
      },
      include: { destination: true },
    });

    return NextResponse.json(
      {
        activity: {
          ...activity,
          estimatedCost: Number(activity.estimatedCost),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/trips/[id]/activities error:", error);
    return NextResponse.json(
      { error: "Failed to add activity." },
      { status: 500 }
    );
  }
}
