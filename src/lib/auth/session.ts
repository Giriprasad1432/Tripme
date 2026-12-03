import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { TripRole } from "@/types";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string | null;
  avatar: string | null;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user || !user.email) {
    return null;
  }

  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email.split("@")[0];
  const avatarUrl =
    (user.user_metadata?.avatar_url as string | undefined) || null;

  try {
    const dbUser = await prisma.user.upsert({
      where: { id: user.id },
      update: {
        email: user.email,
        name: fullName,
        ...(avatarUrl ? { avatar: avatarUrl } : {}),
      },
      create: {
        id: user.id,
        email: user.email,
        name: fullName,
        avatar: avatarUrl,
      },
    });

    return {
      id: dbUser.id,
      email: dbUser.email,
      name: dbUser.name,
      avatar: dbUser.avatar,
    };
  } catch {
    return {
      id: user.id,
      email: user.email,
      name: fullName,
      avatar: avatarUrl,
    };
  }
}

export async function requireApiUser() {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required. Please sign in to continue." },
        { status: 401 }
      ),
    };
  }
  return { user, errorResponse: null };
}

export function resolveTripRole(
  trip: { ownerId: string; members: { userId: string; role: TripRole }[] },
  userId: string
): TripRole | null {
  if (trip.ownerId === userId) return "OWNER";
  const member = trip.members.find((m) => m.userId === userId);
  return member ? member.role : null;
}

export async function requireTripAccess(
  tripId: string,
  userId: string,
  allowedRoles: TripRole[] = ["OWNER", "EDITOR", "VIEWER"]
) {
  const trip = await prisma.trip.findUnique({
    where: { id: tripId },
    include: {
      members: {
        select: { userId: true, role: true },
      },
    },
  });

  if (!trip) {
    return {
      trip: null,
      role: null,
      errorResponse: NextResponse.json({ error: "Trip not found" }, { status: 404 }),
    };
  }

  const role = resolveTripRole(
    {
      ownerId: trip.ownerId,
      members: trip.members.map((m) => ({
        userId: m.userId,
        role: m.role as TripRole,
      })),
    },
    userId
  );

  if (!role || !allowedRoles.includes(role)) {
    return {
      trip: null,
      role: null,
      errorResponse: NextResponse.json(
        { error: "You do not have permission to perform this action on this trip." },
        { status: 403 }
      ),
    };
  }

  return { trip, role, errorResponse: null };
}
