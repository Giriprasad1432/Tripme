import { NextResponse } from "next/server";
import { addDays } from "date-fns";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { createInvitationSchema } from "@/lib/validators/collaboration";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const incoming = await prisma.tripInvitation.findMany({
      where: {
        email: { equals: user.email, mode: "insensitive" },
        status: "PENDING",
      },
      include: {
        trip: {
          select: {
            id: true,
            title: true,
            destination: true,
            startDate: true,
            endDate: true,
            travelers: true,
          },
        },
        inviter: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const sent = await prisma.tripInvitation.findMany({
      where: {
        inviterId: user.id,
      },
      include: {
        trip: {
          select: { id: true, title: true, destination: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ incoming, sent });
  } catch (error) {
    console.error("GET /api/invitations error:", error);
    return NextResponse.json(
      { error: "Failed to load invitations." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createInvitationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid invitation payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { tripId, email, role } = parsed.data;
    const access = await requireTripAccess(tripId, user.id, ["OWNER", "EDITOR"]);
    if (access.errorResponse) return access.errorResponse;

    if (email.toLowerCase() === user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "You are already a member of this trip." },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });

    if (existingUser) {
      const existingMember = await prisma.tripMember.findUnique({
        where: { tripId_userId: { tripId, userId: existingUser.id } },
      });
      if (existingMember) {
        return NextResponse.json(
          { error: "This traveler is already part of the trip." },
          { status: 409 }
        );
      }
    }

    const existingInvite = await prisma.tripInvitation.findFirst({
      where: {
        tripId,
        email: { equals: email, mode: "insensitive" },
        status: "PENDING",
      },
    });

    if (existingInvite) {
      return NextResponse.json(
        { error: "A pending invitation already exists for this email." },
        { status: 409 }
      );
    }

    const invitation = await prisma.tripInvitation.create({
      data: {
        tripId,
        inviterId: user.id,
        email: email.toLowerCase(),
        role,
        expiresAt: addDays(new Date(), 14),
      },
      include: {
        trip: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json({ invitation }, { status: 201 });
  } catch (error) {
    console.error("POST /api/invitations error:", error);
    return NextResponse.json(
      { error: "Failed to create invitation." },
      { status: 500 }
    );
  }
}
