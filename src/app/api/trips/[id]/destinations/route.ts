import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { createDestinationSchema } from "@/lib/validators/trip";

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
    const parsed = createDestinationSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid destination data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const existingCount = await prisma.destination.count({
      where: { tripId: id },
    });

    const destination = await prisma.destination.create({
      data: {
        tripId: id,
        name: parsed.data.name,
        address: parsed.data.address ?? null,
        latitude: parsed.data.latitude,
        longitude: parsed.data.longitude,
        category: parsed.data.category,
        orderIndex: parsed.data.orderIndex ?? existingCount,
        notes: parsed.data.notes ?? null,
      },
    });

    return NextResponse.json({ destination }, { status: 201 });
  } catch (error) {
    console.error("POST /api/trips/[id]/destinations error:", error);
    return NextResponse.json(
      { error: "Failed to add destination stop." },
      { status: 500 }
    );
  }
}
