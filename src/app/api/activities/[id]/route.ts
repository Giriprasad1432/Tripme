import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { updateActivitySchema } from "@/lib/validators/trip";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;

  try {
    const existing = await prisma.activity.findUnique({
      where: { id },
      include: { day: { select: { tripId: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    const access = await requireTripAccess(existing.day.tripId, user.id, [
      "OWNER",
      "EDITOR",
    ]);
    if (access.errorResponse) return access.errorResponse;

    const body = await request.json();
    const parsed = updateActivitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid activity update", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const updated = await prisma.activity.update({
      where: { id },
      data: parsed.data,
      include: { destination: true },
    });

    return NextResponse.json({
      activity: { ...updated, estimatedCost: Number(updated.estimatedCost) },
    });
  } catch (error) {
    console.error("PATCH /api/activities/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update activity." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;

  try {
    const existing = await prisma.activity.findUnique({
      where: { id },
      include: { day: { select: { tripId: true } } },
    });

    if (!existing) {
      return NextResponse.json({ error: "Activity not found" }, { status: 404 });
    }

    const access = await requireTripAccess(existing.day.tripId, user.id, [
      "OWNER",
      "EDITOR",
    ]);
    if (access.errorResponse) return access.errorResponse;

    await prisma.activity.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/activities/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete activity." },
      { status: 500 }
    );
  }
}
