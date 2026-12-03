import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; destId: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id, destId } = await params;
  const access = await requireTripAccess(id, user.id, ["OWNER", "EDITOR"]);
  if (access.errorResponse) return access.errorResponse;

  try {
    const existing = await prisma.destination.findFirst({
      where: { id: destId, tripId: id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Destination stop not found." },
        { status: 404 }
      );
    }

    await prisma.destination.delete({ where: { id: destId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/trips/[id]/destinations/[destId] error:", error);
    return NextResponse.json(
      { error: "Failed to remove destination stop." },
      { status: 500 }
    );
  }
}
