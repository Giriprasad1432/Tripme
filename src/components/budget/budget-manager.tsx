"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Plus,
  Pencil,
  Trash2,
  Wallet,
  Users,
  TrendingUp,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { formatCurrency } from "@/lib/utils/money";
import type { BudgetSummaryResult } from "@/features/expenses/summary";
import type { ExpenseCategory, TripRole } from "@/types";

interface ExpenseItem {
  id: string;
  tripId: string;
  userId: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  spentAt: string;
  user: {
    id: string;
    name: string | null;
    email: string;
  };
}

interface ExpensesResponse {
  expenses: ExpenseItem[];
  summary: BudgetSummaryResult;
  currency: string;
  travelers: number;
}

const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  TRANSPORT: "Transport",
  ACCOMMODATION: "Accommodation",
  FOOD: "Food & Dining",
  ACTIVITIES: "Activities",
  SHOPPING: "Shopping",
  OTHER: "Other",
};

const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  TRANSPORT: "#173F35",
  ACCOMMODATION: "#327D8B",
  FOOD: "#D9A86C",
  ACTIVITIES: "#4F8F79",
  SHOPPING: "#A87035",
  OTHER: "#73857F",
};

export function BudgetManager({
  tripId,
  userRole,
}: {
  tripId: string;
  userRole: TripRole;
}) {
  const queryClient = useQueryClient();
  const canEdit = userRole === "OWNER" || userRole === "EDITOR";

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [category, setCategory] = useState<ExpenseCategory>("FOOD");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [spentAt, setSpentAt] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [formError, setFormError] = useState<string | null>(null);

  const { data, isLoading } = useQuery<ExpensesResponse>({
    queryKey: ["expenses", tripId],
    queryFn: async () => {
      const res = await fetch(`/api/expenses?tripId=${tripId}`);
      if (!res.ok) throw new Error("Failed to load expenses");
      return res.json();
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editingExpense
        ? `/api/expenses/${editingExpense.id}`
        : "/api/expenses";
      const method = editingExpense ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingExpense ? {} : { tripId }),
          category,
          amount: Number(amount),
          description,
          spentAt,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to save expense");
      return json;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses", tripId] });
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
      setDialogOpen(false);
      resetForm();
    },
    onError: (err: Error) => setFormError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (expenseId: string) => {
      const res = await fetch(`/api/expenses/${expenseId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.error || "Failed to delete expense");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses", tripId] });
      queryClient.invalidateQueries({ queryKey: ["trip", tripId] });
    },
  });

  function resetForm() {
    setEditingExpense(null);
    setCategory("FOOD");
    setAmount("");
    setDescription("");
    setSpentAt(format(new Date(), "yyyy-MM-dd"));
    setFormError(null);
  }

  function openNewDialog() {
    resetForm();
    setDialogOpen(true);
  }

  function openEditDialog(exp: ExpenseItem) {
    setEditingExpense(exp);
    setCategory(exp.category);
    setAmount(String(exp.amount));
    setDescription(exp.description);
    setSpentAt(format(new Date(exp.spentAt), "yyyy-MM-dd"));
    setFormError(null);
    setDialogOpen(true);
  }

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-14 text-sm text-ink-muted">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading budget analytics...
      </div>
    );
  }

  const { summary, expenses, currency, travelers } = data;

  const chartData = (Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => ({
    category: CATEGORY_LABELS[cat],
    key: cat,
    amount: summary.byCategory[cat],
    fill: CATEGORY_COLORS[cat],
  }));

  const nonZeroPieData = chartData.filter((d) => d.amount > 0);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-xl font-bold text-ink">
            Trip Budget & Expense Tracker
          </h2>
          <p className="text-xs text-ink-muted">
            Split across {travelers} {travelers === 1 ? "traveler" : "travelers"} •
            Currency: {currency}
          </p>
        </div>

        {canEdit && (
          <Button onClick={openNewDialog}>
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-ink-subtle">Planned Budget</p>
            <p className="mt-1 font-heading text-2xl font-bold text-ink">
              {formatCurrency(summary.plannedBudget, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {formatCurrency(summary.perPersonBudget, currency)} / person
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-ink-subtle">Actual Spending</p>
            <p className="mt-1 font-heading text-2xl font-bold text-ocean">
              {formatCurrency(summary.actualSpent, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {summary.percentUsed}% of planned budget
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-ink-subtle">Remaining Balance</p>
            <p
              className={`mt-1 font-heading text-2xl font-bold ${
                summary.isOverBudget ? "text-destructive" : "text-forest"
              }`}
            >
              {formatCurrency(summary.remainingBalance, currency)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              {summary.isOverBudget ? "Over planned budget" : "Within target"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-ink-subtle">Actual Per Person</p>
            <p className="mt-1 font-heading text-2xl font-bold text-ink">
              {formatCurrency(summary.perPersonSpent, currency)}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-muted">
              <Users className="h-3 w-3" /> Equal split ({travelers})
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-forest" />
              Category Spending
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: "#51635D" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "#51635D" }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                  contentStyle={{
                    borderRadius: "12px",
                    borderColor: "rgba(23,63,53,0.12)",
                  }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.key} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="h-4 w-4 text-ocean" />
              Expense Distribution
            </CardTitle>
          </CardHeader>
          <CardContent className="h-72">
            {nonZeroPieData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-ink-muted">
                Log expenses to view distribution by category.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroPieData}
                    dataKey="amount"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={95}
                    paddingAngle={3}
                  >
                    {nonZeroPieData.map((entry) => (
                      <Cell key={entry.key} fill={entry.fill} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) => formatCurrency(value, currency)}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Per-traveler split */}
      {summary.byTraveler.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Per-Traveler Contributions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {summary.byTraveler.map((t) => (
                <div
                  key={t.userId}
                  className="flex items-center justify-between rounded-xl bg-cream p-3.5"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">{t.name}</p>
                    <p className="text-xs text-ink-muted">
                      Paid: {formatCurrency(t.totalPaid, currency)}
                    </p>
                  </div>
                  <Badge variant={t.netBalance >= 0 ? "default" : "sand"}>
                    {t.netBalance >= 0
                      ? `+${formatCurrency(t.netBalance, currency)}`
                      : formatCurrency(t.netBalance, currency)}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Expense List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recorded Expenses ({expenses.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <div className="py-8 text-center text-sm text-ink-muted">
              No expenses recorded yet. Click &ldquo;Add Expense&rdquo; to start tracking.
            </div>
          ) : (
            <div className="divide-y divide-forest/10">
              {expenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{CATEGORY_LABELS[exp.category]}</Badge>
                      <span className="text-xs text-ink-subtle">
                        {format(new Date(exp.spentAt), "MMM d, yyyy")}
                      </span>
                    </div>
                    <p className="mt-1 font-medium text-ink">{exp.description}</p>
                    <p className="text-xs text-ink-muted">
                      Paid by {exp.user.name || exp.user.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-heading text-base font-bold text-forest">
                      {formatCurrency(exp.amount, currency)}
                    </span>
                    {canEdit && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditDialog(exp)}
                          aria-label="Edit expense"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-forest/5 hover:text-forest"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMutation.mutate(exp.id)}
                          aria-label="Delete expense"
                          className="rounded-lg p-1.5 text-ink-muted hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Add / Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingExpense ? "Edit Expense" : "Add Trip Expense"}
            </DialogTitle>
            <DialogDescription>
              All calculations use exact decimal arithmetic and split across {travelers}{" "}
              travelers.
            </DialogDescription>
          </DialogHeader>

          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {formError}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setFormError(null);
              saveMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label>Category</Label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="flex h-10 w-full rounded-xl border border-forest/15 bg-white px-3 text-sm text-ink"
              >
                {(Object.keys(CATEGORY_LABELS) as ExpenseCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Amount ({currency})</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1500"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input
                  type="date"
                  required
                  value={spentAt}
                  onChange={(e) => setSpentAt(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g., Munnar tea estate homestay deposit"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : "Save Expense"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
