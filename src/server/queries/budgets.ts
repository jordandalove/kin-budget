import { prisma } from "@/lib/prisma";
import { startOfMonth, prevMonth } from "@/lib/month";
import type { Range } from "@/lib/range";

export type BudgetRow = {
  categoryId: string;
  categoryName: string;
  icon: string | null;
  color: string | null;
  budget: number; // 0 if not set
  spent: number;
};

export type BudgetsSummary = {
  rows: BudgetRow[];
  totalBudget: number;
  totalSpent: number;
  /** Average monthly income from the past 3 months (baseline reference). */
  avgMonthlyIncome: number;
  /** Income recorded inside the current range. */
  rangeIncome: number;
  /** The avgMonthlyIncome prorated to the current range length (for Weekly comparison). */
  proratedIncome: number;
};

export async function getBudgetsWithActuals(
  userId: string,
  range: Range
): Promise<BudgetsSummary> {
  const rangeStart = range.start;
  const rangeEnd = range.end;
  // Budget scope = WEEKLY for week range, MONTHLY otherwise.
  const scope: "WEEKLY" | "MONTHLY" =
    range.kind === "week" ? "WEEKLY" : "MONTHLY";

  // Income baseline = last 3 months prior to the range's anchor month.
  const anchorMonthStart = startOfMonth(rangeStart);
  const incomeLookbackStart = prevMonth(prevMonth(prevMonth(anchorMonthStart)));

  const [categories, budgets, spent, incomeAgg, rangeIncomeAgg] =
    await Promise.all([
      prisma.category.findMany({
        where: { userId, isIncome: false },
        orderBy: { name: "asc" },
      }),
      prisma.budget.findMany({
        where: { userId, month: rangeStart, scope },
      }),
      prisma.transaction.groupBy({
        by: ["categoryId"],
        where: {
          userId,
          type: "EXPENSE",
          date: { gte: rangeStart, lt: rangeEnd },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          userId,
          type: "INCOME",
          date: { gte: incomeLookbackStart, lt: anchorMonthStart },
        },
        _sum: { amount: true },
      }),
      prisma.transaction.aggregate({
        where: {
          userId,
          type: "INCOME",
          date: { gte: rangeStart, lt: rangeEnd },
        },
        _sum: { amount: true },
      }),
    ]);

  const budgetById = new Map(
    budgets.map((b) => [b.categoryId, Number(b.amount.toString())])
  );
  const spentById = new Map(
    spent.map((s) => [s.categoryId, Number(s._sum.amount?.toString() ?? "0")])
  );

  const rows: BudgetRow[] = categories.map((c) => ({
    categoryId: c.id,
    categoryName: c.name,
    icon: c.icon,
    color: c.color,
    budget: budgetById.get(c.id) ?? 0,
    spent: spentById.get(c.id) ?? 0,
  }));

  const totalBudget = rows.reduce((sum, r) => sum + r.budget, 0);
  const totalSpent = rows.reduce((sum, r) => sum + r.spent, 0);
  const avgMonthlyIncome =
    Number(incomeAgg._sum.amount?.toString() ?? "0") / 3;
  const rangeIncome = Number(rangeIncomeAgg._sum.amount?.toString() ?? "0");

  // Prorate monthly income to the range length so Week view compares apples
  // to apples (week budget vs ~1/4 of monthly income).
  const rangeDays = Math.max(
    1,
    Math.round((rangeEnd.getTime() - rangeStart.getTime()) / (24 * 60 * 60 * 1000))
  );
  const AVG_DAYS_PER_MONTH = 30.4375;
  let proratedIncome = avgMonthlyIncome;
  if (range.kind === "week") {
    proratedIncome = avgMonthlyIncome * (rangeDays / AVG_DAYS_PER_MONTH);
  } else if (range.kind === "year") {
    proratedIncome = avgMonthlyIncome * 12;
  }

  return {
    rows,
    totalBudget,
    totalSpent,
    avgMonthlyIncome,
    rangeIncome,
    proratedIncome,
  };
}
