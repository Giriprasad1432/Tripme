import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { updateTripSchema } from "@/lib/validators/trip";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;
  const access = await requireTripAccess(id, user.id, ["OWNER", "EDITOR", "VIEWER"]);
  if (access.errorResponse) return access.errorResponse;

  try {
    const trip = await prisma.trip.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, name: true, email: true, avatar: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatar: true } },
          },
          orderBy: { joinedAt: "asc" },
        },
        destinations: { orderBy: { orderIndex: "asc" } },
        days: {
          orderBy: { dayNumber: "asc" },
          include: {
            activities: {
              orderBy: { orderIndex: "asc" },
              include: {
                destination: true,
              },
            },
          },
        },
        expenses: {
          orderBy: { spentAt: "desc" },
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
        invitations: {
          where: { status: "PENDING" },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!trip) {
      return NextResponse.json({ error: "Trip not found" }, { status: 404 });
    }

    return NextResponse.json({
      trip: {
        ...trip,
        budget: Number(trip.budget),
        userRole: access.role,
        days: trip.days.map((d) => ({
          ...d,
          activities: d.activities.map((a) => ({
            ...a,
            estimatedCost: Number(a.estimatedCost),
          })),
        })),
        expenses: trip.expenses.map((e) => ({
          ...e,
          amount: Number(e.amount),
        })),
      },
    });
  } catch (error) {
    console.error("GET /api/trips/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to load trip details." },
      { status: 500 }
    );
  }
}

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
    const parsed = updateTripSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid update payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { destinationOrder, preferences, ...tripFields } = parsed.data;

    if (
      tripFields.startDate &&
      tripFields.endDate &&
      tripFields.endDate < tripFields.startDate
    ) {
      return NextResponse.json(
        { error: "End date must be on or after start date." },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (destinationOrder && destinationOrder.length > 0) {
        for (const item of destinationOrder) {
          await tx.destination.updateMany({
            where: { id: item.id, tripId: id },
            data: { orderIndex: item.orderIndex },
          });
        }
      }

      return tx.trip.update({
        where: { id },
        data: {
          ...tripFields,
          ...(preferences !== undefined
            ? {
                preferences:
                  preferences === null
                    ? Prisma.JsonNull
                    : (preferences as Prisma.InputJsonValue),
              }
            : {}),
        },
      });
    });

    return NextResponse.json({
      trip: { ...updated, budget: Number(updated.budget) },
    });
  } catch (error) {
    console.error("PATCH /api/trips/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update trip." },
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
  const access = await requireTripAccess(id, user.id, ["OWNER"]);
  if (access.errorResponse) return access.errorResponse;

  try {
    await prisma.trip.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/trips/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete trip." },
      { status: 500 }
    );
  }
}
