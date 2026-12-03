import Decimal from "decimal.js";
import type { ExpenseCategory } from "@/types";
import { addMoney, divideMoney, subtractMoney, toDecimal } from "@/lib/utils/money";

export interface ExpenseRecordInput {
  id: string;
  category: ExpenseCategory;
  amount: number | string;
  userId: string;
  userName?: string | null;
}

export interface BudgetSummaryResult {
  plannedBudget: number;
  actualSpent: number;
  remainingBalance: number;
  perPersonBudget: number;
  perPersonSpent: number;
  percentUsed: number;
  isOverBudget: boolean;
  byCategory: Record<ExpenseCategory, number>;
  byTraveler: {
    userId: string;
    name: string;
    totalPaid: number;
    netBalance: number; // positive = owed money, negative = owes share
  }[];
}

const ALL_CATEGORIES: ExpenseCategory[] = [
  "TRANSPORT",
  "ACCOMMODATION",
  "FOOD",
  "ACTIVITIES",
  "SHOPPING",
  "OTHER",
];

export function computeBudgetSummary(
  plannedBudgetInput: number | string,
  travelersCount: number,
  expenses: ExpenseRecordInput[]
): BudgetSummaryResult {
  const safeTravelers = Math.max(1, travelersCount);
  const planned = toDecimal(plannedBudgetInput);

  const categoryTotals: Record<ExpenseCategory, Decimal> = {
    TRANSPORT: new Decimal(0),
    ACCOMMODATION: new Decimal(0),
    FOOD: new Decimal(0),
    ACTIVITIES: new Decimal(0),
    SHOPPING: new Decimal(0),
    OTHER: new Decimal(0),
  };

  const payerTotals = new Map<string, { name: string; total: Decimal }>();

  for (const exp of expenses) {
    const amt = toDecimal(exp.amount);
    categoryTotals[exp.category] = categoryTotals[exp.category].plus(amt);

    const existing = payerTotals.get(exp.userId);
    if (existing) {
      existing.total = existing.total.plus(amt);
    } else {
      payerTotals.set(exp.userId, {
        name: exp.userName || "Traveler",
        total: amt,
      });
    }
  }

  const totalSpent = addMoney(...ALL_CATEGORIES.map((c) => categoryTotals[c]));
  const remaining = subtractMoney(planned, totalSpent);
  const perPersonBudget = divideMoney(planned, safeTravelers);
  const perPersonSpent = divideMoney(totalSpent, safeTravelers);

  const percentUsed = planned.gt(0)
    ? totalSpent.div(planned).mul(100).toDecimalPlaces(1, Decimal.ROUND_HALF_UP).toNumber()
    : 0;

  const byCategory = ALL_CATEGORIES.reduce(
    (acc, cat) => {
      acc[cat] = categoryTotals[cat]
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
        .toNumber();
      return acc;
    },
    {} as Record<ExpenseCategory, number>
  );

  const byTraveler = Array.from(payerTotals.entries()).map(([userId, info]) => ({
    userId,
    name: info.name,
    totalPaid: info.total.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
    netBalance: info.total
      .minus(perPersonSpent)
      .toDecimalPlaces(2, Decimal.ROUND_HALF_UP)
      .toNumber(),
  }));

  return {
    plannedBudget: planned.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
    actualSpent: totalSpent.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
    remainingBalance: remaining.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber(),
    perPersonBudget: perPersonBudget.toNumber(),
    perPersonSpent: perPersonSpent.toNumber(),
    percentUsed,
    isOverBudget: remaining.lt(0),
    byCategory,
    byTraveler,
  };
}
