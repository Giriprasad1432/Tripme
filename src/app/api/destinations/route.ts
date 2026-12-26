import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/auth/session";
import { EXPLORE_DESTINATIONS } from "@/features/destinations/catalog";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const category = (searchParams.get("category") || "all").toLowerCase();
  const budget = (searchParams.get("budget") || "all").toLowerCase();

  const filtered = EXPLORE_DESTINATIONS.filter((dest) => {
    const matchesSearch =
      !q ||
      dest.name.toLowerCase().includes(q) ||
      dest.location.toLowerCase().includes(q) ||
      dest.description.toLowerCase().includes(q) ||
      dest.highlights.some((h) => h.toLowerCase().includes(q));

    const matchesCategory = category === "all" || dest.category === category;

    let matchesBudget = true;
    if (budget === "budget") {
      matchesBudget = dest.estimatedBudgetInr <= 10000;
    } else if (budget === "mid") {
      matchesBudget =
        dest.estimatedBudgetInr > 10000 && dest.estimatedBudgetInr <= 20000;
    } else if (budget === "premium") {
      matchesBudget = dest.estimatedBudgetInr > 20000;
    }

    return matchesSearch && matchesCategory && matchesBudget;
  });

  const savedByName = new Map<string, string>();
  try {
    const user = await getCurrentUser();
    if (user) {
      const savedPlaces = await prisma.savedPlace.findMany({
        where: { userId: user.id },
        select: { id: true, name: true },
      });
      for (const s of savedPlaces) {
        savedByName.set(s.name.toLowerCase(), s.id);
      }
    }
  } catch {
    // Public catalog remains usable even when database is unconfigured
  }

  const destinations = filtered.map((dest) => {
    const savedId = savedByName.get(dest.name.toLowerCase()) ?? null;
    return {
      ...dest,
      isSaved: Boolean(savedId),
      savedId,
    };
  });

  return NextResponse.json({ destinations });
}
