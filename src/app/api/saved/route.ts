import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser } from "@/lib/auth/session";

const savePlaceSchema = z.object({
  name: z.string().min(1).max(160),
  location: z.string().min(1).max(160),
  category: z.string().min(1).max(60),
  latitude: z.number().optional().nullable(),
  longitude: z.number().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  description: z.string().max(1500).optional().nullable(),
  estimatedBudget: z.coerce.number().min(0).optional().nullable(),
});

export async function GET() {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const places = await prisma.savedPlace.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      places: places.map((p) => ({
        ...p,
        estimatedBudget: p.estimatedBudget ? Number(p.estimatedBudget) : null,
      })),
    });
  } catch (error) {
    console.error("GET /api/saved error:", error);
    return NextResponse.json(
      { error: "Failed to load saved places." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = savePlaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid place payload", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const saved = await prisma.savedPlace.upsert({
      where: {
        userId_name_location: {
          userId: user.id,
          name: parsed.data.name,
          location: parsed.data.location,
        },
      },
      update: {
        category: parsed.data.category,
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
        imageUrl: parsed.data.imageUrl ?? null,
        description: parsed.data.description ?? null,
        estimatedBudget: parsed.data.estimatedBudget ?? null,
      },
      create: {
        userId: user.id,
        name: parsed.data.name,
        location: parsed.data.location,
        category: parsed.data.category,
        latitude: parsed.data.latitude ?? null,
        longitude: parsed.data.longitude ?? null,
        imageUrl: parsed.data.imageUrl ?? null,
        description: parsed.data.description ?? null,
        estimatedBudget: parsed.data.estimatedBudget ?? null,
      },
    });

    return NextResponse.json(
      {
        place: {
          ...saved,
          estimatedBudget: saved.estimatedBudget
            ? Number(saved.estimatedBudget)
            : null,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/saved error:", error);
    return NextResponse.json(
      { error: "Failed to save place." },
      { status: 500 }
    );
  }
}
