import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { id } = await params;

  try {
    const existing = await prisma.savedPlace.findFirst({
      where: { id, userId: user.id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Saved place not found." },
        { status: 404 }
      );
    }

    await prisma.savedPlace.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/saved/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to remove saved place." },
      { status: 500 }
    );
  }
}
