import { prisma } from "@/lib/prisma";
import type { Range } from "@/lib/range";

export type CategoryTotal = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  amount: number;
};

export type DashboardData = {
  income: number;
  expenses: number;
  remaining: number;
  byCategory: CategoryTotal[];
  recent: {
    id: string;
    amount: number;
    type: "INCOME" | "EXPENSE";
    date: Date;
    description: string | null;
    category: { name: string; icon: string | null; color: string | null };
  }[];
};

export async function getDashboardData(
  userId: string,
  range: Range
): Promise<DashboardData> {
  const gte = range.start;
  const lt = range.end;

  const [income, expenses, byCategoryRaw, recent] = await Promise.all([
    prisma.transaction.aggregate({
      where: { userId, type: "INCOME", date: { gte, lt } },
      _sum: { amount: true },
    }),
    prisma.transaction.aggregate({
      where: { userId, type: "EXPENSE", date: { gte, lt } },
      _sum: { amount: true },
    }),
    prisma.transaction.groupBy({
      by: ["categoryId"],
      where: { userId, type: "EXPENSE", date: { gte, lt } },
      _sum: { amount: true },
    }),
    prisma.transaction.findMany({
      where: { userId, date: { gte, lt } },
      include: { category: true },
      orderBy: { date: "desc" },
      take: 5,
    }),
  ]);

  const categoryIds = byCategoryRaw.map((r) => r.categoryId);
  const categoryMeta = categoryIds.length
    ? await prisma.category.findMany({
        where: { id: { in: categoryIds } },
        select: { id: true, name: true, icon: true, color: true },
      })
    : [];
  const metaById = new Map(categoryMeta.map((c) => [c.id, c]));

  const byCategory: CategoryTotal[] = byCategoryRaw
    .map((r) => {
      const m = metaById.get(r.categoryId);
      return {
        categoryId: r.categoryId,
        name: m?.name ?? "Unknown",
        icon: m?.icon ?? null,
        color: m?.color ?? null,
        amount: Number(r._sum.amount?.toString() ?? "0"),
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const incomeNum = Number(income._sum.amount?.toString() ?? "0");
  const expensesNum = Number(expenses._sum.amount?.toString() ?? "0");

  return {
    income: incomeNum,
    expenses: expensesNum,
    remaining: incomeNum - expensesNum,
    byCategory,
    recent: recent.map((t) => ({
      id: t.id,
      amount: Number(t.amount.toString()),
      type: t.type,
      date: t.date,
      description: t.description,
      category: {
        name: t.category.name,
        icon: t.category.icon,
        color: t.category.color,
      },
    })),
  };
}
