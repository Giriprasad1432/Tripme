import { describe, expect, it } from "vitest";
import { addMoney, divideMoney, formatCurrency, subtractMoney } from "@/lib/utils/money";
import { computeBudgetSummary } from "@/features/expenses/summary";

describe("Money & Budget Calculations", () => {
  it("handles exact decimal arithmetic without floating point drift", () => {
    expect(addMoney(0.1, 0.2).toNumber()).toBe(0.3);
    expect(subtractMoney(40000, 12345.67).toNumber()).toBe(27654.33);
    expect(divideMoney(100, 3).toNumber()).toBe(33.33);
  });

  it("formats INR currency properly", () => {
    expect(formatCurrency(40000, "INR")).toContain("40,000");
  });

  it("computes accurate category totals and per-person splits", () => {
    const summary = computeBudgetSummary(40000, 4, [
      { id: "1", category: "TRANSPORT", amount: 8000, userId: "u1", userName: "Aarav" },
      { id: "2", category: "ACCOMMODATION", amount: 12000, userId: "u2", userName: "Diya" },
      { id: "3", category: "FOOD", amount: 5000, userId: "u1", userName: "Aarav" },
      { id: "4", category: "ACTIVITIES", amount: 3000, userId: "u3", userName: "Kabir" },
    ]);

    expect(summary.plannedBudget).toBe(40000);
    expect(summary.actualSpent).toBe(28000);
    expect(summary.remainingBalance).toBe(12000);
    expect(summary.perPersonBudget).toBe(10000);
    expect(summary.perPersonSpent).toBe(7000);
    expect(summary.isOverBudget).toBe(false);
    expect(summary.byCategory.TRANSPORT).toBe(8000);
    expect(summary.byCategory.ACCOMMODATION).toBe(12000);

    const aarav = summary.byTraveler.find((t) => t.userId === "u1");
    expect(aarav?.totalPaid).toBe(13000);
    expect(aarav?.netBalance).toBe(6000);
  });

  it("flags over-budget trips accurately", () => {
    const summary = computeBudgetSummary(10000, 2, [
      { id: "1", category: "FOOD", amount: 12500, userId: "u1" },
    ]);

    expect(summary.isOverBudget).toBe(true);
    expect(summary.remainingBalance).toBe(-2500);
  });
});
