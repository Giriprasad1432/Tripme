import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;
  const access = await requireTripAccess(id, user.id, [
    "OWNER",
    "EDITOR",
    "VIEWER",
  ]);
  if (access.errorResponse) return access.errorResponse;

  try {
    const members = await prisma.tripMember.findMany({
      where: { tripId: id },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
      },
      orderBy: { joinedAt: "asc" },
    });

    const invitations = await prisma.tripInvitation.findMany({
      where: { tripId: id, status: "PENDING" },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      members,
      invitations,
      currentUserRole: access.role,
    });
  } catch (error) {
    console.error("GET /api/trips/[id]/members error:", error);
    return NextResponse.json(
      { error: "Failed to load trip members." },
      { status: 500 }
    );
  }
}
