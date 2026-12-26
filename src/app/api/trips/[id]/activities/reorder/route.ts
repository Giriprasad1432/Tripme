import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { reorderActivitiesSchema } from "@/lib/validators/trip";

export async function PATCH(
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
    const parsed = reorderActivitiesSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid reorder payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const day = await prisma.tripDay.findFirst({
      where: { id: parsed.data.dayId, tripId: id },
    });

    if (!day) {
      return NextResponse.json(
        { error: "Day does not belong to this trip." },
        { status: 404 }
      );
    }

    await prisma.$transaction(
      parsed.data.orderedActivityIds.map((activityId, idx) =>
        prisma.activity.updateMany({
          where: { id: activityId, dayId: day.id },
          data: { orderIndex: idx },
        })
      )
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PATCH /api/trips/[id]/activities/reorder error:", error);
    return NextResponse.json(
      { error: "Failed to reorder activities." },
      { status: 500 }
    );
  }
}
