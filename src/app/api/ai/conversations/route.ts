import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const conversations = await prisma.aIConversation.findMany({
      where: { userId: user.id },
      include: {
        messages: { orderBy: { createdAt: "asc" } },
      },
      orderBy: { updatedAt: "desc" },
      take: 20,
    });

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error("GET /api/ai/conversations error:", error);
    return NextResponse.json(
      { error: "Failed to load AI conversations." },
      { status: 500 }
    );
  }
}
