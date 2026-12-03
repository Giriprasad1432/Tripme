import { NextResponse } from "next/server";
import { searchPlacesExternal } from "@/lib/maps/geocoding";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";
  const limitParam = Number(searchParams.get("limit") || "6");
  const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), 15) : 6;

  if (q.trim().length < 2) {
    return NextResponse.json(
      { error: "Please provide at least 2 characters to search places." },
      { status: 400 }
    );
  }

  try {
    const places = await searchPlacesExternal(q, limit);
    return NextResponse.json({ places });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to search places.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
