import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";

const respondSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"]),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;

  try {
    const body = await request.json();
    const parsed = respondSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid action. Expected ACCEPT or DECLINE." },
        { status: 400 }
      );
    }

    const invitation = await prisma.tripInvitation.findUnique({
      where: { id },
    });

    if (!invitation) {
      return NextResponse.json(
        { error: "Invitation not found." },
        { status: 404 }
      );
    }

    if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
      return NextResponse.json(
        { error: "This invitation was sent to a different email address." },
        { status: 403 }
      );
    }

    if (invitation.status !== "PENDING") {
      return NextResponse.json(
        { error: `Invitation has already been ${invitation.status.toLowerCase()}.` },
        { status: 400 }
      );
    }

    if (parsed.data.action === "DECLINE") {
      const updated = await prisma.tripInvitation.update({
        where: { id },
        data: { status: "DECLINED" },
      });
      return NextResponse.json({ invitation: updated });
    }

    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.tripInvitation.update({
        where: { id },
        data: { status: "ACCEPTED" },
      });

      const member = await tx.tripMember.upsert({
        where: {
          tripId_userId: {
            tripId: invitation.tripId,
            userId: user.id,
          },
        },
        update: { role: invitation.role },
        create: {
          tripId: invitation.tripId,
          userId: user.id,
          role: invitation.role,
        },
      });

      return { updated, member };
    });

    return NextResponse.json({
      invitation: result.updated,
      member: result.member,
    });
  } catch (error) {
    console.error("POST /api/invitations/[id]/respond error:", error);
    return NextResponse.json(
      { error: "Failed to respond to invitation." },
      { status: 500 }
    );
  }
}
