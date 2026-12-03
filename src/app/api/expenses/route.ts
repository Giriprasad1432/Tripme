import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireApiUser, requireTripAccess } from "@/lib/auth/session";
import { createExpenseSchema } from "@/lib/validators/expense";
import { computeBudgetSummary } from "@/features/expenses/summary";
import type { ExpenseCategory } from "@/types";

export async function GET(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  const { searchParams } = new URL(request.url);
  const tripId = searchParams.get("tripId");

  if (!tripId) {
    return NextResponse.json(
      { error: "tripId query parameter is required." },
      { status: 400 }
    );
  }

  const access = await requireTripAccess(tripId, user.id, [
    "OWNER",
    "EDITOR",
    "VIEWER",
  ]);
  if (access.errorResponse || !access.trip) return access.errorResponse!;

  try {
    const expenses = await prisma.expense.findMany({
      where: { tripId },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { spentAt: "desc" },
    });

    const formatted = expenses.map((e) => ({
      ...e,
      amount: Number(e.amount),
    }));

    const summary = computeBudgetSummary(
      Number(access.trip.budget),
      access.trip.travelers,
      formatted.map((e) => ({
        id: e.id,
        category: e.category as ExpenseCategory,
        amount: e.amount,
        userId: e.userId,
        userName: e.user.name || e.user.email,
      }))
    );

    return NextResponse.json({
      expenses: formatted,
      summary,
      currency: access.trip.currency,
      travelers: access.trip.travelers,
    });
  } catch (error) {
    console.error("GET /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to load expenses." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const { user, errorResponse } = await requireApiUser();
  if (errorResponse || !user) return errorResponse!;

  try {
    const body = await request.json();
    const parsed = createExpenseSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid expense data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const access = await requireTripAccess(parsed.data.tripId, user.id, [
      "OWNER",
      "EDITOR",
    ]);
    if (access.errorResponse) return access.errorResponse;

    const expense = await prisma.expense.create({
      data: {
        tripId: parsed.data.tripId,
        userId: user.id,
        category: parsed.data.category,
        amount: parsed.data.amount,
        description: parsed.data.description,
        spentAt: parsed.data.spentAt ?? new Date(),
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    return NextResponse.json(
      { expense: { ...expense, amount: Number(expense.amount) } },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/expenses error:", error);
    return NextResponse.json(
      { error: "Failed to record expense." },
      { status: 500 }
    );
  }
}
