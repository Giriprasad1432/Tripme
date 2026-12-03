import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { createDaySchema } from "@/lib/validators/trip";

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
    const parsed = createDaySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid day data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const day = await prisma.tripDay.create({
      data: {
        tripId: id,
        dayNumber: parsed.data.dayNumber,
        date: parsed.data.date,
        title: parsed.data.title ?? `Day ${parsed.data.dayNumber}`,
        notes: parsed.data.notes ?? null,
      },
      include: { activities: true },
    });

    return NextResponse.json({ day }, { status: 201 });
  } catch (error) {
    console.error("POST /api/trips/[id]/days error:", error);
    return NextResponse.json(
      { error: "Failed to add trip day." },
      { status: 500 }
    );
  }
}
