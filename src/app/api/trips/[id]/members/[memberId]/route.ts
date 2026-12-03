import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { updateMemberRoleSchema } from "@/lib/validators/collaboration";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id, memberId } = await params;
  const access = await requireTripAccess(id, user.id, ["OWNER"]);
  if (access.errorResponse || !access.trip) return access.errorResponse!;

  try {
    const body = await request.json();
    const parsed = updateMemberRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid role", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const member = await prisma.tripMember.findFirst({
      where: { id: memberId, tripId: id },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    if (member.userId === access.trip.ownerId) {
      return NextResponse.json(
        { error: "Cannot downgrade the trip owner's role." },
        { status: 400 }
      );
    }

    const updated = await prisma.tripMember.update({
      where: { id: memberId },
      data: { role: parsed.data.role },
      include: {
        user: { select: { id: true, name: true, email: true, avatar: true } },
      },
    });

    return NextResponse.json({ member: updated });
  } catch (error) {
    console.error("PATCH /api/trips/[id]/members/[memberId] error:", error);
    return NextResponse.json(
      { error: "Failed to update member role." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; memberId: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id, memberId } = await params;
  const access = await requireTripAccess(id, user.id, [
    "OWNER",
    "EDITOR",
    "VIEWER",
  ]);
  if (access.errorResponse || !access.trip) return access.errorResponse!;

  try {
    const member = await prisma.tripMember.findFirst({
      where: { id: memberId, tripId: id },
    });

    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    if (member.userId === access.trip.ownerId) {
      return NextResponse.json(
        { error: "Trip owner cannot be removed." },
        { status: 400 }
      );
    }

    const isOwner = access.role === "OWNER";
    const isSelf = member.userId === user.id;

    if (!isOwner && !isSelf) {
      return NextResponse.json(
        { error: "Only the trip owner can remove other members." },
        { status: 403 }
      );
    }

    await prisma.tripMember.delete({ where: { id: memberId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/trips/[id]/members/[memberId] error:", error);
    return NextResponse.json(
      { error: "Failed to remove member." },
      { status: 500 }
    );
  }
}
